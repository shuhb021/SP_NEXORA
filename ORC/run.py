import uvicorn
import sys
from pathlib import Path

# Add project root to sys.path so ORC modules resolve cleanly
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

if __name__ == "__main__":
    from ORC.config import settings
    print(f"Starting {settings.APP_NAME} on http://{settings.HOST}:{settings.PORT}")
    print(f"Interactive Swagger documentation available at http://{settings.HOST}:{settings.PORT}/docs")
    uvicorn.run(
        "ORC.api.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=False
    )
