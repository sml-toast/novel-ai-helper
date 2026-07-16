"""应用配置 - 环境变量 + 默认值"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database — absolute path so uvicorn can start from project root or backend dir
    database_url: str = "sqlite+aiosqlite:////Users/simpleli/xiaoshuoxiezuo/backend/data/xiaoshuoxiezuo.db"

    # Frontend URL (CORS)
    frontend_url: str = "http://localhost:3000"

    # OpenAI
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"

    # Anthropic
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-opus-20240229"

    # Ollama (local fallback)
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3"

    # AI provider priority: openai > anthropic > ollama
    primary_provider: str = "openai"
    fallback_provider: str = "ollama"

    # App
    secret_key: str = "dev-secret-change-in-production"
    debug: bool = True

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
