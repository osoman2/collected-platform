"""
Token counting utilities
"""
import tiktoken
from typing import Optional


class TokenCounter:
    """Token counter for different models"""
    
    def __init__(self, model: str = "gpt-4"):
        """Initialize token counter with model encoding"""
        try:
            self.encoding = tiktoken.encoding_for_model(model)
        except KeyError:
            # Fallback to cl100k_base encoding (used by GPT-4)
            self.encoding = tiktoken.get_encoding("cl100k_base")
    
    def count_tokens(self, text: str) -> int:
        """Count tokens in text"""
        return len(self.encoding.encode(text))
    
    def estimate_tokens(self, text: str) -> int:
        """Estimate tokens (faster approximation)"""
        # Rough estimate: 1 token ≈ 4 characters
        return len(text) // 4
    
    @staticmethod
    def get_max_tokens(model: str) -> int:
        """Get maximum tokens for a model"""
        model_limits = {
            "gpt-4o": 128000,
            "gpt-4-turbo": 128000,
            "gpt-4": 8192,
            "gpt-3.5-turbo": 16385,
            "llama-3.3-70b-versatile": 32768,
        }
        return model_limits.get(model, 8192)

