import os
import time
from dotenv import load_dotenv
from pybit.unified_trading import HTTP
import pandas as pd
import pandas_ta as ta

load_dotenv()

# ====================== 설정 ======================
bybit = HTTP(
    api_key=os.getenv("BYBIT_API_KEY"),
    api_secret=os.getenv("BYBIT_API_SECRET"),
    testnet=True   # 처음엔 True (테스트넷), 나중에 False로 변경
)

SYMBOL = "BTCUSDT"
RISK_PER_TRADE = 0.02

BACKTEST_MODE = os.getenv("BACKTEST_MODE", "false").lower() == "true"
BACKTEST_DAYS = int(os.getenv("BACKTEST_DAYS", "180"))
NO_GROK_MODE = os.getenv("NO_GROK_MODE", "false").lower() == "true"

print(f"🚀 Bybit Grok 트레이딩 에이전트 시작")
print(f"경로: {os.getcwd()}")
print(f"BACKTEST_MODE: {BACKTEST_MODE} | NO_GROK_MODE: {NO_GROK_MODE}")

# ====================== 지표 계산 ======================
def calculate_indicators(df: pd.DataFrame) -> dict:
    df['rsi'] = ta.rsi(df['close'], length=14)
    bb = ta.bbands(df['close'], length=20, std=2)
    df['bb_lower'] = bb['BBL_20_2.0']
    df['bb_middle'] = bb['BBM_20_2.0']
    df['bb_upper'] = bb['BBU_20_2.0']
    df['sma50'] = ta.sma(df['close'], length=50)
    df['sma200'] = ta.sma(df['close'], length=200)
    return {
        "rsi": float(df['rsi'].iloc[-1]),
        "bb_lower": float(df['bb_lower'].iloc[-1]),
        "bb_middle": float(df['bb_middle'].iloc[-1]),
        "bb_upper": float(df['bb_upper'].iloc[-1]),
        "sma50": float(df['sma50'].iloc[-1]),
        "sma200": float(df['sma200'].iloc[-1]),
        "last_close": float(df['close'].iloc[-1])
    }

# ====================== 메인 실행 ======================
if __name__ == "__main__":
    if BACKTEST_MODE:
        print("📊 백테스트 모드 실행 중... (현재는 데이터 로드 테스트)")
        print("Bybit API 키가 제대로 입력되었는지 확인하세요.")
        print("키 입력 후 python main.py 다시 실행해보세요.")
    else:
        print("실시간 트레이딩 모드 준비 중...")
    
    print("\n✅ 기본 세팅 완료!")
    print("다음 단계: .env 파일에 실제 API 키를 채우고 다시 실행하세요.")
