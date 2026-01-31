import streamlit as st

def setup_page():
    st.set_page_config(
        page_title="JustNext",
        page_icon="⚡",
        layout="centered"
    )

def apply_custom_css():
    custom_css = """
        <style>
            /* Hide Streamlit standard menu and footer */
            #MainMenu {visibility: hidden;}
            footer {visibility: hidden;}
            header {visibility: hidden;}
            
            /* Custom Title Style */
            .title-text {
                font-family: 'Helvetica', sans-serif;
                color: #2C3E50;
                text-align: center;
                font-weight: 700;
            }
            
            /* Custom Subtitle Style */
            .subtitle-text {
                font-family: 'Helvetica', sans-serif;
                color: #7F8C8D;
                text-align: center;
                margin-bottom: 20px;
            }
        </style>
    """
    st.markdown(custom_css, unsafe_allow_html=True)

def display_header():
    st.markdown("<h1 class='title-text'>⚡ JustNext</h1>", unsafe_allow_html=True)
    st.markdown("<p class='subtitle-text'>Focus on what matters.</p>", unsafe_allow_html=True)