import os

import httpx

MODEL = os.getenv("OPENROUTER_MODEL", "liquid/lfm-3-1.7b:free")


def call_openrouter(messages, response_format=None):
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise RuntimeError("OPENROUTER_API_KEY is not configured")

    with httpx.Client(timeout=30) as client:
        response = client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": os.getenv("OPENROUTER_MODEL", MODEL),
                "messages": messages,
                **({"response_format": response_format} if response_format else {}),
            },
        )
        response.raise_for_status()
        data = response.json()
    return data["choices"][0]["message"]["content"]
