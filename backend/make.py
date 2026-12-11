
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def create_file(path, content=""):
    full_path = os.path.join(BASE_DIR, path)

    os.makedirs(os.path.dirname(full_path), exist_ok=True)

    if not os.path.exists(full_path):
        with open(full_path, "w", encoding="utf-8") as file:
            file.write(content)
        print(f"Created: {path}")
    else:
        print(f"Already exists: {path}")


def make_controller(name):
    name = name.lower()

    create_file(
        f"app/controllers/{name}_controller.py",
        f'''def index():
    return {{"message": "{name} controller working"}}
'''
    )


def make_model(name):
    name = name.capitalize()

    create_file(
        f"app/models/{name.lower()}_model.py",
        f'''# Define your {name} database model here
'''
    )


def make_schema(name):
    name = name.capitalize()

    create_file(
        f"app/schemas/{name.lower()}_schema.py",
        f'''from pydantic import BaseModel

class {name}Schema(BaseModel):
    pass
'''
    )


def make_service(name):
    name = name.lower()

    create_file(
        f"app/services/{name}_service.py",
        f'''def process_{name}():
    return {{"message": "{name} service working"}}
'''
    )


def make_route(name):
    name = name.lower()

    create_file(
        f"app/routes/{name}_routes.py",
        f'''from fastapi import APIRouter
from app.controllers.{name}_controller import index

router = APIRouter(prefix="/{name}", tags=["{name.capitalize()}"])

router.get("/")(index)
'''
    )


if __name__ == "__main__":

    if len(sys.argv) < 3:
        print("Usage: python make.py [controller|model|schema|service|route|all] Name")
        sys.exit()

    command = sys.argv[1].lower()
    name = sys.argv[2]

    commands = {
        "controller": make_controller,
        "model": make_model,
        "schema": make_schema,
        "service": make_service,
        "route": make_route
    }

    if command == "all":
        for function in commands.values():
            function(name)

    elif command in commands:
        commands[command](name)

    else:
        print("Invalid command")
