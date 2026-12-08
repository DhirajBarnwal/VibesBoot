# VibeBot Infrastructure (Terraform + Ansible)

**Terraform** creates the server on AWS. **Ansible** configures it and deploys the app.

```
Terraform  ->  EC2 server + firewall + writes ansible/inventory.ini
Ansible    ->  Node.js, app code, .env, systemd service, Nginx
Browser    ->  Nginx (port 80) -> React files, and /api -> Node (port 5000) -> MongoDB Atlas
```

## Before you start (Windows users)
Ansible does not run on Windows directly. Install **WSL2 (Ubuntu)** and run everything below inside it.

In WSL install the tools:
```bash
sudo apt update && sudo apt install -y python3-pip pipx unzip
pipx install ansible
# Terraform: follow https://developer.hashicorp.com/terraform/install (Ubuntu/Debian section)
# AWS CLI:   https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
```

You also need:
- An AWS account and an IAM user with access keys, then run `aws configure`
- Your code pushed to a **GitHub repo** (public is easiest)
- A MongoDB Atlas connection string and your AI API key (the server needs them in `vars.yml`)

## 1. Make an SSH key (inside WSL, not under /mnt/c)
```bash
ssh-keygen -t ed25519 -f ~/.ssh/vibebot
```

## 2. Create the server with Terraform
```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # optional: lock SSH to your IP
terraform init
terraform plan
terraform apply
```
When it finishes it prints `public_ip` and writes `ansible/inventory.ini`.

## 3. Configure and deploy with Ansible
```bash
cd ../ansible
cp vars.example.yml vars.yml      # fill in repo_url, mongo_uri, gemini_api_key
ansible-playbook playbook.yml
```
Wait for "VibeBot is live", then open `http://<public_ip>` in your browser.

Keep secrets safe: do not commit `vars.yml`. Better, encrypt it:
```bash
ansible-vault encrypt vars.yml
ansible-playbook playbook.yml --ask-vault-pass
```

## 4. Update the app later
Push to GitHub, then run `ansible-playbook playbook.yml` again. It pulls, rebuilds and restarts.

## 5. Stop paying
```bash
cd ../terraform
terraform destroy
```

## Atlas note
MongoDB Atlas must allow the server's IP (Network Access). For a college demo you can allow `0.0.0.0/0`.

## Useful checks on the server
```bash
ssh -i ~/.ssh/vibebot ubuntu@<public_ip>
sudo systemctl status vibebot
sudo journalctl -u vibebot -f      # live app logs
curl localhost/api/health
```

## Monitoring (Nagios is optional)
For this project, `/api/health`, systemd (auto-restart) and journald logs are enough.
Nagios is only worth adding if your course requires a monitoring tool.
