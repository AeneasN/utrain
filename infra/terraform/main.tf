# Daily workout summary Lambda, its schedule, and error alerting.
#
#   EventBridge rule (cron) ──invokes──▶ Lambda ──logs──▶ CloudWatch Logs
#                                          │
#                                  Errors metric ≥ 1 in 5 min
#                                          ▼
#                               CloudWatch alarm ──▶ SNS topic ──▶ email
#
# Build the zip first: ../../lambdas/workout_summary/build.sh

locals {
  lambda_zip = "${path.module}/../../lambdas/workout_summary/dist/workout_summary.zip"
}

# ---------------------------------------------------------------------------
# IAM: the identity the Lambda runs as
# ---------------------------------------------------------------------------

# Trust policy: only the Lambda service may assume this role.
data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  name               = "${var.function_name}-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

# Permissions: write its own logs to CloudWatch, nothing else.
resource "aws_iam_role_policy_attachment" "lambda_logs" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# ---------------------------------------------------------------------------
# Lambda function and its log group
# ---------------------------------------------------------------------------

# Created by Terraform (rather than by Lambda on first run) so it has a retention period
# and is deleted on `terraform destroy`. Lambda writes to /aws/lambda/<function name>.
resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.function_name}"
  retention_in_days = 14
}

resource "aws_lambda_function" "workout_summary" {
  function_name = var.function_name
  role          = aws_iam_role.lambda.arn
  runtime       = "python3.12" # same version the CI job tests on
  handler       = "handler.lambda_handler"
  timeout       = 30
  memory_size   = 128

  # The hash changes whenever the zip does, which is what tells Terraform to upload new code.
  filename         = local.lambda_zip
  source_code_hash = filebase64sha256(local.lambda_zip)

  environment {
    variables = {
      DATA_SOURCE       = var.data_source
      DB_HOST           = var.db_host
      DB_PORT           = tostring(var.db_port)
      POSTGRES_DB       = var.db_name
      POSTGRES_USER     = var.db_user
      POSTGRES_PASSWORD = var.db_password
      FORCE_FAIL        = tostring(var.force_fail)
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.lambda_logs,
    aws_cloudwatch_log_group.lambda,
  ]
}

# ---------------------------------------------------------------------------
# EventBridge schedule
# ---------------------------------------------------------------------------

resource "aws_cloudwatch_event_rule" "daily" {
  name                = "${var.function_name}-daily"
  description         = "Builds yesterday's workout summaries"
  schedule_expression = var.schedule_expression
  state               = var.schedule_enabled ? "ENABLED" : "DISABLED"
}

resource "aws_cloudwatch_event_target" "lambda" {
  rule = aws_cloudwatch_event_rule.daily.name
  arn  = aws_lambda_function.workout_summary.arn
}

# Resource-based policy on the Lambda: lets this one rule (and nothing else) invoke it.
resource "aws_lambda_permission" "allow_eventbridge" {
  statement_id  = "AllowEventBridgeInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.workout_summary.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.daily.arn
}

# ---------------------------------------------------------------------------
# Alerting: SNS topic + email, and the CloudWatch alarm that publishes to it
# ---------------------------------------------------------------------------

resource "aws_sns_topic" "alarms" {
  name = "${var.function_name}-alarms"
}

# Stays "PendingConfirmation" until the link in AWS's confirmation email is clicked.
resource "aws_sns_topic_subscription" "alarm_email" {
  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name        = "${var.function_name}-errors"
  alarm_description = "The workout summary Lambda threw at least once in 5 minutes. Check its logs: filter event = \"summary_failed\"."

  namespace   = "AWS/Lambda"
  metric_name = "Errors"

  dimensions = {
    FunctionName = aws_lambda_function.workout_summary.function_name
  }

  statistic           = "Sum"
  period              = 300 # 5 minutes
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"

  # The Lambda runs once a day, so most 5-minute windows have no data at all.
  # Treat those as healthy instead of leaving the alarm in INSUFFICIENT_DATA.
  treat_missing_data = "notBreaching"

  alarm_actions = [aws_sns_topic.alarms.arn] # email when it goes into ALARM
  ok_actions    = [aws_sns_topic.alarms.arn] # and again when it recovers
}
