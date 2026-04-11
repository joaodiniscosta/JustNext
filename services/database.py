import streamlit as st
from sqlalchemy import text

conn = st.connection(
    "supabase", 
    type="sql",
    pool_pre_ping=True,
    pool_recycle=300,
    pool_timeout=30
)

# Returns all pending tasks with categories and due dates.
@st.cache_data(show_spinner=False)
def get_todos(username):

    query = text("""
        SELECT id, task, category, due_date 
        FROM todos 
        WHERE completed = false AND username = :user 
        ORDER BY due_date ASC NULLS LAST, created_at ASC
    """)
    return conn.query(query.text, params={"user": username}, ttl=0)

# Inserts a new task with category and optional due date
def add_todo(task_text, category, due_date, username):

    with conn.session as s:
        s.execute(
            text("INSERT INTO todos (task, category, due_date, username) VALUES (:task, :category, :due_date, :user)"),
            {"task": task_text, "category": category, "due_date": due_date, "user": username}
        )
        s.commit()
    st.cache_data.clear()    

# Marks a task as completed
def complete_todo(task_id):
    with conn.session as s:
        s.execute(text("UPDATE todos SET completed = true WHERE id = :id"), {"id": task_id})
        s.commit()
    st.cache_data.clear()