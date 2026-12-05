terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # State is kept locally (terraform.tfstate, git-ignored) for now. It contains the
  # DB password in plain text, so don't share it. Moving to an S3 backend is a later step.
}

provider "aws" {
  region = var.aws_region

  # Tags every resource this config creates, so they're easy to find in the console
  # and on the bill.
  default_tags {
    tags = {
      Project   = "utrain"
      ManagedBy = "terraform"
    }
  }
}
