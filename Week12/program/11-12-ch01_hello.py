from google import genai
from google.genai import types

MODEL = "gemini-2.5-flash"
client = genai.Client()

resp = client.models.generate_content(
    model=MODEL,
    contents="用一句話解釋什麼是 API。",
    config=types.GenerateContentConfig(
        max_output_tokens=1024,
    ),
)

print(resp.text)
print(resp.candidates[0].finish_reason)  # 為什麼停下來？（第 5 章的主角）
print(resp.usage_metadata)               # input / output tokens，用來算錢
print(resp.candidates[0].content.parts)  # 是一個「區塊列表」，不是單純字串

"""
輸出：
API 是一套定義了如何讓不同軟體程式互相溝通、請求服務或資料的規則。
FinishReason.STOP
cache_tokens_details=None cached_content_token_count=None candidates_token_count=23 candidates_tokens_details=None prompt_token_count=9 prompt_tokens_details=[ModalityTokenCount(
  modality=<MediaModality.TEXT: 'TEXT'>,
  token_count=9
)] thoughts_token_count=982 tool_use_prompt_token_count=None tool_use_prompt_tokens_details=None total_token_count=1014 traffic_type=None
[Part(
  text='API 是一套定義了如何讓不同軟體程式互相溝通、請求服務或資料的規則。'
)]

"""