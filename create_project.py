
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.join(BASE_DIR, "backend")

folders = [
    "app",
    "app/controllers",
    "app/models",
    "app/schemas",
    "app/routes",
    "app/services",
    "app/core",
    "app/utils",
    "uploads",
    "converted",
]

files = [
    "app/__init__.py",
    "app/main.py",
    "app/controllers/__init__.py",
    "app/models/__init__.py",
    "app/schemas/__init__.py",
    "app/routes/__init__.py",
    "app/services/__init__.py",
    "app/core/__init__.py",
    "app/utils/__init__.py",
    ".env",
    "requirements.txt",
]

for folder in folders:
    os.makedirs(os.path.join(PROJECT_DIR, folder), exist_ok=True)

for file in files:
    path = os.path.join(PROJECT_DIR, file)

    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            if file == "app/main.py":
                f.write(
                    "from fastapi import FastAPI\n\n"
                    "app = FastAPI(title='FileCraft API')\n\n"
                    "@app.get('/')\n"
                    "def home():\n"
                    "    return {'message': 'FileCraft API is running'}\n"
                )

print("FileCraft backend structure created successfully!")
