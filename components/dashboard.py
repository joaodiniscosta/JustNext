import streamlit as st
import datetime
import services.database as database

# Static mapping of categories to icons
CATEGORY_ICONS = {
    "Work": "💼",
    "Personal": "🏠",
    "Urgent": "🚨",
    "Studies": "🎓"
}
CATEGORIES = list(CATEGORY_ICONS.keys())

# Render top nav bar
def render_top_menu(supabase):
    
    col_space, col_menu = st.columns([80, 20])
    
    with col_menu:
        name = st.session_state['name'].split()[0]
        
        with st.popover(f"👤 {name}"):
            if st.button("Profile", use_container_width=True):
                st.toast("Profile page coming soon!", icon="🚧")
                
            if st.button("Logout", use_container_width=True):
                supabase.auth.sign_out()
                st.session_state.clear()
                st.rerun()

# Render input form and task listing
def render_task_area():
    
    current_user = st.session_state["username"]

    # 1. Input form for new tasks
    with st.form(key="add_task_form", clear_on_submit=True):
        st.markdown('<div class="task-form-marker"></div>', unsafe_allow_html=True)

        col_cat, col_date, col_task = st.columns([3, 3, 8])
        
        with col_cat:
            selected_cat = st.selectbox("Category", options=CATEGORIES, label_visibility="collapsed")
            
        with col_task:
            new_todo = st.text_input("Task Description", placeholder="What needs to be done?", label_visibility="collapsed")
            
        with col_date:
            tomorrow = datetime.date.today() + datetime.timedelta(days=1)
            selected_date = st.date_input(
                "Due Date", 
                value=None, 
                min_value=tomorrow,
                format="DD-MM-YYYY", 
                label_visibility="collapsed"
            )
                
        submit_button = st.form_submit_button("Add Task")
            
        if submit_button and new_todo:
            database.add_todo(new_todo, selected_cat, selected_date, current_user)
            st.toast(f"Added to {selected_cat}!", icon="🚀")
            st.rerun()

    st.divider()

    # 2. Filter and display tasks
    tabs = st.tabs(["All"] + CATEGORIES)

    with st.spinner("Organizing your tasks..."):
        todos_df = database.get_todos(current_user)

    for i, tab_name in enumerate(["All"] + CATEGORIES):
        with tabs[i]:
            
            if tab_name == "All":
                filtered_df = todos_df
            else:
                filtered_df = todos_df[todos_df['category'] == tab_name]

            if filtered_df.empty:
                st.info(f"No pending tasks in {tab_name}.")
            else:
                _render_task_list(filtered_df, tab_name)

# Auxiliary function to inject custom CSS for styling
def _render_task_list(dataframe, tab_name):
    
    for _, row in dataframe.iterrows():
        col_task, col_date_display = st.columns([8, 2])
        
        with col_task:
            icon = CATEGORY_ICONS.get(row['category'], "📌")
            
            # Special styling for urgent tasks
            if row['category'] == 'Urgent':
                task_label = f"{icon} {row['task']} [](#urgent)"
            else:
                task_label = f"{icon} {row['task']}"
            
            if st.checkbox(task_label, key=f"task_{row['id']}_{tab_name}"):
                database.complete_todo(row['id'])
                st.rerun()
                
        with col_date_display:
            if row['due_date']:
                formatted_date = row['due_date'].strftime('%d-%m-%Y')
                st.markdown(
                    f"<div style='text-align: right; opacity: 0.4; padding-top: 5px; font-size: 0.9em;'>"
                    f"📅 {formatted_date}</div>", 
                    unsafe_allow_html=True
                )