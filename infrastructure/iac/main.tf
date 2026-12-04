terraform {
  required_version = ">= 1.7.0"
  required_providers {
    local = { source = "hashicorp/local", version = "~> 2.5" }
  }
}

# Infrastructure provider and deployment target are intentionally left to the deployment environment.
locals {
  service_name = "pangest"
  api_port     = 3000
  web_port     = 5173
}
