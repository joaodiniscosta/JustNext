import os

FILEPATH = "todos.txt"

def get_todos(filepath=FILEPATH):
    """ Reads todo list form txt file"""
    if not os.path.exists(filepath):
        with open(filepath, "w") as file:
            pass
            
    with open(filepath, "r") as file:
        todos = file.readlines()
    return todos

def write_todos(todos_arg, filepath=FILEPATH):
    """ Writes todo list in txt file """
    with open(filepath, "w") as file:
        file.writelines(todos_arg)