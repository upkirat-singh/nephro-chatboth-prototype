from flask import Flask, request, jsonify
from flask_cors import CORS
import re
import time
from database import get_db
from models import Service, Clinic, Job, Insurance, Feedback, FAQ, ContactInfo
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def send_email_notification(name, email, phone, feedback_text):
    import os
    import datetime

    SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    port_val = os.getenv("SMTP_PORT", "465")
    SMTP_PORT = int(port_val) if port_val.isdigit() else 465
    SENDER_EMAIL = os.getenv("SENDER_EMAIL", "your-system-notifications@gmail.com")
    SENDER_PASSWORD = os.getenv("SENDER_PASSWORD", "your-app-specific-password") 
    RECEIVER_EMAIL = os.getenv("RECEIVER_EMAIL", "care-support@yourdomain.in")   

    msg = MIMEMultipart()
    msg["From"] = SENDER_EMAIL
    msg["To"] = RECEIVER_EMAIL

    if email == "N/A":
        msg["Subject"] = f"🚨 New Patient Callback Request - {name}"
        body = f"""
        Hello Support Team,

        A new patient callback request has been submitted via the website chatbot:

        -----------------------------------------
         Patient Name:  {name}
         Phone Number:  {phone}
        -----------------------------------------

        📝 Request Context:
        "{feedback_text}"

        This record has also been logged securely in the local SQLite database.
        """
    else:
        msg["Subject"] = f"🚨 New Nephroplus Patient Feedback - {name}"
        body = f"""
        Hello Support Team,

        A new patient experience feedback form has been submitted via the website chatbot:

        -----------------------------------------
         Patient Name:  {name}
         Email Address: {email}
         Phone Number:  {phone if phone else 'Not provided'}
        -----------------------------------------

        📝 Feedback Content:
        "{feedback_text}"

        This record has also been logged securely in the local SQLite database.
        """
    msg.attach(MIMEText(body, "plain"))

    # Log/append to local sent_emails.log file
    try:
        BASE_DIR = os.path.abspath(os.path.dirname(__file__))
        log_path = os.path.join(BASE_DIR, "sent_emails.log")
        log_entry = f"""
==================================================
Date/Time: {datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")}
From: {SENDER_EMAIL}
To: {RECEIVER_EMAIL}
Subject: {msg["Subject"]}
--------------------------------------------------
{body.strip()}
==================================================
"""
        with open(log_path, "a", encoding="utf-8") as log_file:
            log_file.write(log_entry)
        print("Email notification successfully appended to sent_emails.log!")
    except Exception as log_err:
        print(f"Failed to log email to sent_emails.log: {log_err}")

    # Attempt real SMTP delivery (will gracefully log if credentials/SMTP fail)
    try:
        with smtplib.SMTP_SSL(SMTP_SERVER, SMTP_PORT) as server:
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, RECEIVER_EMAIL, msg.as_string())
        print("Feedback email notification sent successfully!")
    except Exception as e:
            print(f"Failed to send real SMTP email notification: {e}")


app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

RATE_LIMIT_WINDOW = 60  # seconds
RATE_LIMIT_MAX_REQUESTS = 15  # requests per window
chat_request_history = {}

def is_rate_limited(ip):
    now = time.time()
    if ip not in chat_request_history:
        chat_request_history[ip] = []
    
    # Filter out timestamps older than the rate limit window
    chat_request_history[ip] = [t for t in chat_request_history[ip] if now - t < RATE_LIMIT_WINDOW]
    
    if len(chat_request_history[ip]) >= RATE_LIMIT_MAX_REQUESTS:
        return True
    
    chat_request_history[ip].append(now)
    return False

# Medical safety keywords to identify diagnostic queries
MEDICAL_KEYWORDS = [
    r"\bpain\b", r"\bchest\b", r"\bsymptom", r"\bdisease", r"\bdiagnos",
    r"\bcure\b", r"\bmedicine\b", r"\bdrug\b", r"\bheart attack\b",
    r"\bstroke\b", r"\bbreath", r"\bbleed", r"\binjur", r"\bsick\b",
    r"\bfever\b", r"\bcough\b", r"\bheadache\b", r"\bprescri", r"\bcancer\b"
]

def contains_medical_queries(text):
    text_lower = text.lower()
    for pattern in MEDICAL_KEYWORDS:
        if re.search(pattern, text_lower):
            return True
    return False

# Utility to match FAQs using basic keyword matching (Jaccard similarity)
def find_best_faq(user_query):
    user_tokens = set(re.findall(r'\w+', user_query.lower()))
    if not user_tokens:
        return None

    with get_db() as db:
        faqs = db.query(FAQ).all()

    
    best_match = None
    highest_score = 0.0
    
    # Simple stop words to filter out for better matching
    stop_words = {'the', 'a', 'an', 'to', 'for', 'in', 'of', 'on', 'at', 'by', 'how', 'what', 'where', 'do', 'i', 'you', 'is', 'are', 'can'}
    user_filtered = user_tokens - stop_words
    
    for faq in faqs:
        q_tokens = set(re.findall(r'\w+', faq.question.lower()))
        q_filtered = q_tokens - stop_words
        
        # Calculate Jaccard similarity score
        intersection = user_filtered.intersection(q_filtered)
        union = user_filtered.union(q_filtered)
        
        if not union:
            score = 0.0
        else:
            score = len(intersection) / len(union)
            
        if score > highest_score:
            highest_score = score
            best_match = faq
            
    # a small threshold to ensure relevance
    if highest_score >= 0.15:
        return {"question": best_match.question, "answer": best_match.answer, "category": best_match.category}
    return None

def get_all_insurance_companies():
    """Return list of all insurance companies with provider, plan, and coverage details."""
    with get_db() as db:
        insurance = db.query(Insurance).all()
        return [{"id": i.id, "provider_name": i.provider_name, "plan_name": i.plan_name, "coverage_details": i.coverage_details} for i in insurance]


@app.route('/api/services', methods=['GET'])
def get_services():
    try:
        with get_db() as db:
            services = db.query(Service).all()
            result = [{"id": s.id, "name": s.name, "description": s.description, "eligibility": s.eligibility, "contact_info": s.contact_info} for s in services]
            return jsonify({"result": result, "quick_access": ["services", "clinics", "insurance", "jobs", "feedback"]}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/clinics', methods=['GET'])
def get_clinics():
    city = request.args.get('city')
    try:
        with get_db() as db:
            query = db.query(Clinic)
            if city:
                query = query.filter(Clinic.city.ilike(f"%{city.strip()}%"))
            clinics = query.all()
            result = [{"id": c.id, "name": c.name, "address": c.address, "city": c.city, "phone": c.phone} for c in clinics]
            return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/insurance', methods=['GET'])
def get_insurance():
    # Optional query to filter by provider or plan name
    query = request.args.get('query')
    try:
        if query:
            with get_db() as db:
                insurance = db.query(Insurance).filter(
                    (Insurance.provider_name.ilike(f"%{query.strip()}%")) |
                    (Insurance.plan_name.ilike(f"%{query.strip()}%"))
                ).all()
                result = [{"id": i.id, "provider_name": i.provider_name, "plan_name": i.plan_name, "coverage_details": i.coverage_details} for i in insurance]
                return jsonify(result), 200
        else:
            # No query: return all partnered insurance companies (provider + plan)
            companies = get_all_insurance_companies()
            return jsonify(companies), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/jobs', methods=['GET'])
def get_jobs():
    try:
        with get_db() as db:
            jobs = db.query(Job).all()
            result = [{"id": j.id, "title": j.title, "department": j.department, "description": j.description, "eligibility": j.eligibility, "application_link": j.application_link} for j in jobs]
            return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/feedback', methods=['POST'])
def submit_feedback():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    phone = data.get('phone', '').strip()
    feedback = data.get('feedback', '').strip()
    
    # Validation
    if not name or not email or not feedback:
        return jsonify({"error": "Missing required fields: 'name', 'email', and 'feedback' are mandatory."}), 400
        
    email_regex = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
    if not re.match(email_regex, email):
        return jsonify({"error": "Invalid email address format."}), 400
        
    try:
        with get_db() as db:
            feedback_entry = Feedback(name=name, email=email, phone=phone, feedback=feedback)
            db.add(feedback_entry)
            db.commit()
        
        # Trigger the Email Dispatch (wrapped in try-except to avoid SMTP configuration failures blocking database writes)
        try:
            send_email_notification(name, email, phone, feedback)
        except Exception as email_err:
            print(f"SMTP Notification skipped/failed: {email_err}")

        return jsonify({"success": True, "message": "Feedback submitted successfully. Thank you!"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500



@app.route('/api/chat', methods=['POST'])
def chat():
    # 1. Rate Limiting Check
    ip = request.headers.get('X-Forwarded-For', request.remote_addr)
    if is_rate_limited(ip):
        return jsonify({
            "response": "You are sending messages too quickly. Please wait a moment before sending another message.",
            "error": "rate_limited"
        }), 429
        
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    
    if not message:
        return jsonify({"error": "Message body is empty."}), 400
        
    # 2. Medical Safety Check
    if contains_medical_queries(message):
        return jsonify({"response": "I am an AI assistant designed to help with general questions and administrative information. I am not a physician and cannot provide medical advice, diagnoses, or treatment suggestions.\n\n🚨 **If you are experiencing a medical emergency, please call 911 or visit the nearest emergency room immediately.**", "is_medical_disclaimer": True, "quick_access": ["services", "clinics", "insurance", "jobs", "feedback"]}), 200
        
    # 3. Find FAQ Match
    faq_match = find_best_faq(message)
    if faq_match:
        return jsonify({
            "response": faq_match['answer'],
            "faq_category": faq_match['category'],
            "matched_question": faq_match['question']
        }), 200
        
    # 4. Fallback response for unmatched questions
    return jsonify({
        "response": "I'm sorry, I couldn't find a direct answer to that question. I can assist you with general clinic information, services, careers, and insurance providers.\n\nWould you like to try one of our quick action options below?",
        "suggest_quick_actions": True
    }), 200


# New endpoint to collect contact information after clinic/service inquiry
@app.route('/api/contact', methods=['POST'])
def submit_contact():
    """Accept contact details (name, phone, request_type) and store them.
    Sends an email notification to support with the collected info.
    Expected JSON payload: {"name": "...", "phone": "...", "request_type": "clinic"|"service"}
    """
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    request_type = data.get('request_type', '').strip().lower()

    if not name or not phone or request_type not in {'clinic', 'service'}:
        return jsonify({"error": "Missing or invalid fields: 'name', 'phone', and valid 'request_type' ('clinic' or 'service') required."}), 400

    try:
        with get_db() as db:
            contact_entry = ContactInfo(name=name, phone=phone, request_type=request_type)
            db.add(contact_entry)
            db.commit()
        # Send email notification
        try:
            send_email_notification(name, "N/A", phone, f"User requested info about a {request_type} and provided contact details.")
        except Exception as email_err:
            print(f"SMTP Notification for contact skipped/failed: {email_err}")
        return jsonify({"success": True, "message": "Contact information recorded successfully."}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Existing entry point
if __name__ == '__main__':
    app.run(debug=True, port=5000)
