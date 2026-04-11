import streamlit as st

def setup_page():
    st.set_page_config(
        page_title="JustNext",
        page_icon="⚡",
        layout="centered"
    )

def apply_custom_css():
    """Applies custom CSS to hide default elements and fix button position."""
    custom_css = """
        <style>
            #MainMenu {visibility: hidden;}
            footer {visibility: hidden;}
            header {visibility: hidden;}
            
            
            div[data-testid="stCheckbox"]:has(a[href="#urgent"]) {
                box-shadow: 0 0 12px rgba(255, 75, 75, 0.50);
                padding: 5px 10px;
                border-radius: 6px;
                margin-left: -10px;
            }

            .block-container {
                padding-top: 2rem !important;
            }

            div[data-testid="stPopoverBody"] {
                min-width: 120px !important;
                width: 120px !important;
                padding: 10px !important;
            }

            div[data-testid="stPopoverBody"] button {
                background-color: transparent !important;
                border: none !important;
                box-shadow: none !important;
                padding: 5px 0 !important;
                display: flex !important;
                justify-content: flex-start !important;
            }

            div[data-testid="stPopoverBody"] button p {
                text-align: left !important;
                margin: 0 !important;
                font-weight: normal !important;
            }

            div[data-testid="stPopoverBody"] button:hover p {
                color: #ff4b4b !important;
            }

            div[data-testid="stForm"]:has(.task-form-marker) div[data-testid="stFormSubmitButton"] {
                display: none !important;
            }
            
            div[data-testid="stStatusWidget"] {
                display: none !important;
            }

            .title-text {
                font-family: 'Helvetica', sans-serif;
                color: #2C3E50;
                text-align: center;
                font-weight: 700;
            }
            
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