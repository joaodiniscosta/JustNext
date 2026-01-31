import streamlit as st
import functions
import styles

# Setup Page & Styles
styles.setup_page()
styles.apply_custom_css()
styles.display_header()

# Add Task Logic
def add_todo():
    new_todo = st.session_state["new_todo"]

    if new_todo:
        todos = functions.get_todos()

        todos.append(new_todo + "\n")
        functions.write_todos(todos)

        st.session_state["new_todo"] = ""
        st.toast("Task added successfully!", icon="🚀")

# Load Data
todos = functions.get_todos()

# Display Tasks
with st.container():
    if not todos:
        st.info("Everything is clear! No pending tasks.")
    
    for index, todo in enumerate(todos):
        key_unique = f"{index}-{todo}"
        checkbox = st.checkbox(todo.strip(), key=key_unique)
        
        if checkbox:
            todos.pop(index)
            functions.write_todos(todos)
            
            st.rerun()

# Input Section
st.divider()

st.text_input(
    label="New Task", 
    label_visibility="hidden",
    placeholder="What needs to be done?", 
    on_change=add_todo, 
    key='new_todo'
)