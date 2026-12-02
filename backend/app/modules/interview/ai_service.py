import os
import json
from urllib.request import Request, urlopen
from urllib.error import URLError
from fastapi import HTTPException


def _validate_questions(raw) -> list[str]:
    if not isinstance(raw, list):
        raise ValueError("Expected a list of question")
    if len(raw) != 3:
        raise ValueError("Expected exactly three questions")
    cleaned = []
    for question in raw:
        if not isinstance(question, str):
            raise ValueError("Each questions must be a string")
        question = question.strip()
        if not question:
            raise ValueError("Questions cannot be blank")
        cleaned.append(question)
    if len({question.casefold() for question in cleaned}) != 3:
        raise ValueError("Expected three distinct questions") 
    return cleaned

def generate_questions(field: str) -> list[str]:
    account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")
    token = os.getenv("CLOUDFLARE_API_TOKEN")
    if not account_id or not token:
        raise HTTPException(status_code=503, detail="Question generation is not configured.")
    model = "@cf/meta/llama-3.1-8b-instruct"
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"
    headers = {"Authorization": f"Bearer {token}"}
    prompt = (
        f"Write exactly three distinct interview questions about {field}. "
        "Return only a JSON array of three strings, one question per string. "
        "Do not include numbering, Markdown, or surrounding text."
    )
    body = json.dumps({"prompt": prompt}).encode("utf-8")
    headers["Content-Type"] = "application/json"
    request = Request(url, data=body, headers=headers, method="POST")
    try:
        with urlopen(request, timeout=15) as response:
            pyload = json.load(response)
    
        raw_questions = json.loads(pyload["result"]["response"])
        return _validate_questions(raw_questions)
    except(TimeoutError, URLError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Question generation is unavailable, Pleas try again later.",
        ) from exc
    except(KeyError, TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=502,
            detail="The Ai provider returned an invalid set of questions.",
        ) from exc