output "lambda_function_name" {
  value = aws_lambda_function.workout_summary.function_name
}

output "log_group" {
  value = aws_cloudwatch_log_group.lambda.name
}

output "alarm_name" {
  value = aws_cloudwatch_metric_alarm.lambda_errors.alarm_name
}

output "sns_topic_arn" {
  value = aws_sns_topic.alarms.arn
}
