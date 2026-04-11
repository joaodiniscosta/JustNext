# JustNext ⚡

JustNext is a minimalist, cloud-connected Todo Application designed to help you focus on your immediate tasks. Built with **Python**, **Streamlit**, and **Supabase**, it features a clean UI, secure authentication, and persistent cloud storage.

## 🚀 Features

* **User Authentication:** Secure Sign Up and Log In powered by Supabase Auth.
* **Cloud Data Persistence:** Tasks are securely saved in a PostgreSQL database hosted on Supabase.
* **Minimalist Design:** Custom CSS for a clean, distraction-free interface.
* **Task Management:** Categorize, add due dates, and complete tasks instantly.
* **Modular Architecture:** Clean code separation into components, services, and utilities for high maintainability.

## 🛠️ Technologies Used

* **Frontend:** Streamlit
* **Backend & Auth:** Supabase
* **Database:** PostgreSQL (via SQLAlchemy & Psycopg2)
* **Language:** Python 3.12+

## 📂 Project Structure

```text
JustNext/
├── app.py                  # Main application router and entry point
├── components/             # UI Components
│   ├── auth_ui.py          # Login and Sign Up interfaces
│   └── dashboard.py        # Private task management area
├── services/               # Backend Logic
│   └── database.py         # Database connection and SQL queries
├── utils/                  # Utilities
│   └── styles.py           # Custom CSS and page configuration
├── .streamlit/             
│   └── secrets.toml        # Local environment variables (Git ignored)
├── requirements.txt        # Project dependencies
└── README.md               # Project documentation
