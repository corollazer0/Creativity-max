"""
공통 설정 — 모든 실습 파일 상단에서 import
Windows 한글 인코딩 문제 해결 + API 클라이언트 초기화
"""
import sys, io

# Windows 터미널 한글 깨짐 방지
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")

from dotenv import load_dotenv
from google import genai

# .env에서 API 키 로드
load_dotenv()

# Gemini 클라이언트 (이걸 import해서 바로 사용)
client = genai.Client()
