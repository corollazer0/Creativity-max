# Oracle VPS + nginx 배포

정적 파일만 서빙합니다. 서버 프로그램·DB가 없으므로 nginx만 있으면 됩니다.
이 설정과 스크립트의 복사 단계는 nginx 1.24(Ubuntu 24.04)에서 띄워, 보안 헤더(CSP)가 켜진 상태로 전 기능이 동작하는 것을 확인했습니다.
Oracle Cloud 쪽 단계(방화벽, 인증서)는 실제 서버에서 해 보지 못했으니 아래 순서대로 확인하며 진행하세요.

## 1. 처음 한 번

```bash
# 패키지 (Ubuntu)                         # Oracle Linux 는: sudo dnf install -y nginx git rsync
sudo apt update && sudo apt install -y nginx git rsync

# 코드 받기
git clone https://github.com/corollazer0/Creativity-max.git ~/Creativity-max
cd ~/Creativity-max/인테리어

# nginx 설정: server_name 을 도메인 또는 공인 IP로 고친다
sudo cp deploy/nginx.conf.example /etc/nginx/conf.d/interior-pm.conf
sudo nano /etc/nginx/conf.d/interior-pm.conf

# 파일 복사 + nginx 반영
bash deploy/deploy.sh --no-pull
```

- Ubuntu 기본 사이트(`/etc/nginx/sites-enabled/default`)가 같은 80 포트를 잡고 있으면 `server_name`이 맞지 않는 요청은 그쪽으로 갑니다. IP로만 접속할 거라면 `sudo rm /etc/nginx/sites-enabled/default` 로 지우세요.
- 저장소가 비공개라면 clone 할 때 GitHub 토큰이나 배포 키가 필요합니다.

## 2. 방화벽 (Oracle Cloud에서 가장 자주 막히는 부분)

두 군데를 모두 열어야 합니다.

1. **Oracle Cloud 콘솔**: 인스턴스의 서브넷 → Security List(또는 NSG) → Ingress Rule 추가: Source `0.0.0.0/0`, TCP, 포트 `80` 과 `443`.
2. **서버 안의 방화벽**
   ```bash
   # Ubuntu 이미지 (iptables 규칙이 기본으로 들어 있음)
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save

   # Oracle Linux 이미지 (firewalld)
   sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload
   ```

확인: `curl -I http://localhost/` 는 되는데 밖에서 안 열리면 방화벽 문제입니다.

## 3. HTTPS (권장)

도메인의 A 레코드를 서버 IP로 연결한 뒤:

```bash
sudo apt install -y certbot python3-certbot-nginx     # Oracle Linux: sudo dnf install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 내도메인
```

HTTP로도 대부분 동작하지만, 주소 복사 버튼과 공유 시트는 브라우저가 HTTPS에서만 허용합니다(HTTP에서는 주소를 직접 길게 눌러 복사).

## 4. 업데이트

```bash
cd ~/Creativity-max/인테리어 && bash deploy/deploy.sh
```

main 을 pull 받아 `/var/www/interior-pm` 으로 복사하고 nginx 를 다시 읽습니다. 다른 경로를 쓰려면 `WEB_ROOT=/경로 bash deploy/deploy.sh` 로 실행하고 nginx 설정의 `root` 도 같이 바꾸세요.

## 알아둘 것

- **기록은 서버가 아니라 각 기기의 브라우저에 저장됩니다.** 서버를 옮기거나 주소가 바뀌면(예: GitHub Pages → 내 도메인) 브라우저는 다른 사이트로 보므로 기록이 따라오지 않습니다. 옮기기 전에 설정 › 내보내기로 백업하고 새 주소에서 가져오세요.
- 주소를 아는 사람은 누구나 앱 화면을 열 수 있습니다(내 기록은 보이지 않음). 가족만 쓰게 하려면 nginx 설정 맨 아래의 비밀번호 설정 주석을 푸세요.
- 글꼴(Pretendard)은 jsDelivr에서 불러옵니다. 서버에서 외부 접속이 막혀 있어도 사용자 휴대폰이 받는 것이라 문제없습니다.
