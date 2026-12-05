import os
import sys
import paramiko

host = os.environ.get("SSH_HOST", "")
user = os.environ.get("SSH_USER", "root")
password = os.environ.get("SSH_PASS", "")

local_path = sys.argv[1]
remote_path = sys.argv[2]

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(host, username=user, password=password, timeout=20, look_for_keys=False, allow_agent=False)

sftp = client.open_sftp()

# 逐级创建远端目录
parts = remote_path.strip("/").split("/")[:-1]
current = ""
for part in parts:
    current += "/" + part
    try:
        sftp.stat(current)
    except IOError:
        sftp.mkdir(current)

sftp.put(local_path, remote_path)
size = sftp.stat(remote_path).st_size
print("uploaded %s -> %s (%d bytes)" % (local_path, remote_path, size))
sftp.close()
client.close()
