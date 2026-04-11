import streamlit as st

# Render auth forms and handle communication with Supabase
def render(supabase):
    
    tab_login, tab_signup = st.tabs(["Login", "Sign Up"])
    
    with tab_login:
        with st.form("login_form"):
            email = st.text_input("Email")
            password = st.text_input("Password", type="password")
            
            if st.form_submit_button("Login", use_container_width=True):
                try:
                    auth_response = supabase.auth.sign_in_with_password({"email": email, "password": password})
                    user_id = auth_response.user.id
                    
                    # Fetch user profile
                    profile = supabase.table('profiles').select('username, name').eq('id', user_id).execute()
                    
                    if profile.data:
                        st.session_state["username"] = profile.data[0]['username']
                        st.session_state["name"] = profile.data[0]['name']
                        st.session_state["user_id"] = user_id
                        st.session_state["authentication_status"] = True
                        st.rerun()
                except Exception:
                    st.error("Invalid credentials.")

    with tab_signup:
        with st.form("signup_form"):
            new_name = st.text_input("First and Last Name")
            new_email = st.text_input("Email")
            new_password = st.text_input("Password", type="password")
            
            if st.form_submit_button("Sign Up", use_container_width=True):
                auto_username = new_email.split('@')[0] if '@' in new_email else new_email
                try:
                    supabase.auth.sign_up({
                        "email": new_email,
                        "password": new_password,
                        "options": {
                            "data": {
                                "username": auto_username,
                                "name": new_name
                            }
                        }
                    })
                    st.success("Account created! You MUST verify your email before logging in.")
                except Exception as e:
                    st.error(f"Error during registration: {str(e)}")