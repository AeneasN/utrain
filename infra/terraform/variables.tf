variable "aws_region" {
  description = "AWS region to deploy into."
  type        = string
  default     = "eu-central-1"
}

variable "function_name" {
  description = "Name of the Lambda function (also prefixes the role, rule, topic and alarm)."
  type        = string
  default     = "utrain-workout-summary"
}

variable "schedule_expression" {
  description = "When EventBridge runs the Lambda. Cron fields are in UTC."
  type        = string
  default     = "cron(0 6 * * ? *)" # 06:00 UTC daily: summarizes the previous day
}

variable "schedule_enabled" {
  description = "Whether the daily schedule is on. Keep it off until the Lambda can reach a database, or every run fails and the alarm emails you daily."
  type        = bool
  default     = false
}

variable "alarm_email" {
  description = "Email address that receives alarm notifications. AWS sends a confirmation link first."
  type        = string
}

variable "force_fail" {
  description = "Sets FORCE_FAIL=true on the Lambda so every invocation throws. Only for testing the alarm; set back to false afterwards."
  type        = bool
  default     = false
}

# --- Database connection (same names as the repo's .env) ---

variable "db_host" {
  description = "Hostname of the PostgreSQL database the Lambda reads from. Must be reachable from AWS."
  type        = string
}

variable "db_port" {
  type    = number
  default = 5432
}

variable "db_name" {
  type    = string
  default = "trainer_app"
}

variable "db_user" {
  type = string
}

variable "db_password" {
  description = "Passed to the Lambda as an environment variable. Stored in plain text in Terraform state."
  type        = string
  sensitive   = true
}
