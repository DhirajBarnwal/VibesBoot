variable "aws_region" {
  description = "AWS region (ap-south-1 = Mumbai)"
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  type    = string
  default = "vibebot"
}

variable "instance_type" {
  description = "Check which type is free-tier eligible for your account and region"
  type        = string
  default     = "t3.micro"
}

variable "public_key_path" {
  type    = string
  default = "~/.ssh/vibebot.pub"
}

variable "private_key_path" {
  type    = string
  default = "~/.ssh/vibebot"
}

variable "allowed_ssh_cidr" {
  description = "Who may SSH in. Use your own IP like 203.0.113.5/32 instead of the open default."
  type        = string
  default     = "0.0.0.0/0"
}
