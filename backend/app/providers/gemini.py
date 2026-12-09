"""Structured Gemini calls. Candidate content is never logged."""

import logging
from time import sleep

from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def generate_structured[ModelT: BaseModel](
    schema: type[ModelT],
    system_instruction: str,
    user_content: str,
    *,
    temperature: float = 0,
) -> ModelT | None:
    settings = get_settings()
    if not settings.gemini_api_key:
        return None
    for attempt in range(2):
        try:
            with genai.Client(
                api_key=settings.gemini_api_key,
                http_options=types.HttpOptions(timeout=20_000),
            ) as client:
                response = client.models.generate_content(
                    model=settings.gemini_model,
                    contents=user_content,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        response_mime_type="application/json",
                        response_schema=schema,
                        temperature=temperature,
                        max_output_tokens=4096,
                    ),
                )
            if response.parsed is not None:
                return schema.model_validate(response.parsed)
            if response.text:
                return schema.model_validate_json(response.text)
            return None
        except errors.APIError as exc:
            if attempt == 0 and exc.code in {429, 500, 502, 503, 504}:
                sleep(0.5)
                continue
            logger.warning("Gemini request failed (%s)", type(exc).__name__)
        except Exception as exc:
            # Keep credentials and candidate content out of logs.
            logger.warning("Gemini request failed (%s)", type(exc).__name__)
        break
    return None
