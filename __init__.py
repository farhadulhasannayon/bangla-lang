__version__ = "1.0.0"

from .translator import translate
from .runner import run_source

__all__ = ["translate", "run_source", "__version__"]
