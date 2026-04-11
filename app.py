import streamlit as st
from supabase import create_client
import utils.styles as styles
import components.auth_ui as auth_ui
import components.dashboard as dashboard

# 1. Global page setup and custom CSS
styles.setup_page()
styles.apply_custom_css()

# 2. DB startup
supabase = create_client(st.secrets["supabase"]["url"], st.secrets["supabase"]["key"])

# 3. Session state
if "authentication_status" not in st.session_state:
    st.session_state["authentication_status"] = False

# 4. Screen Routing
if not st.session_state.get("authentication_status"):
    styles.display_header()
    auth_ui.render(supabase)
else:
    dashboard.render_top_menu(supabase)
    styles.display_header()
    dashboard.render_task_area()

# 5. Welcome Notification
if st.session_state.get("authentication_status") and not st.session_state.get("welcome_toast_shown"):
    name = st.session_state['name'].split()[0]
    st.toast(f"Welcome back, {name}! 👋", icon="🎉")
    st.session_state["welcome_toast_shown"] = True