import sqlite3, os

# Path to the SQLite DB (relative to this script location)
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DB_PATH = os.path.join(BASE_DIR, 'healthcare.db')

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

rows = [
    ("Medi Assist Insurance TPA Pvt. Ltd", "Standard Plan", "Cashless coverage."),
    ("FHPL TPA Limited", "Standard Plan", "Cashless coverage."),
    ("VIDAL HEALTH INSURANCE TPA PVT. LTD", "Standard Plan", "Cashless coverage."),
    ("Paramount Health Services & Insurance TPA Pvt. Ltd. Health TPA", "Standard Plan", "Cashless coverage."),
    ("Reliance General Insurance Company Limited", "Standard Plan", "Cashless coverage."),
    ("ICICI Lombard Health Care", "Standard Plan", "Cashless coverage."),
    ("Bajaj Allianz General Insurance Company Limited", "Standard Plan", "Cashless coverage."),
    ("Niva Bupa Health Insurance", "Standard Plan", "Cashless coverage."),
    ("HDFC Ergo General Insurance co ltd", "Standard Plan", "Cashless coverage."),
    ("Future Generali India Insurance co ltd", "Standard Plan", "Cashless coverage."),
    ("ManipalCigna Health Insurance Company Limited", "Standard Plan", "Cashless coverage."),
    ("Universal Sompo General Insurance Company Limited", "Standard Plan", "Cashless coverage."),
    ("Aditya Birla Health Insurance", "Standard Plan", "Cashless coverage."),
    ("Magma HDI General Insurance Company Ltd", "Standard Plan", "Cashless coverage."),
    ("TATA AIG General Insurance", "Standard Plan", "Cashless coverage."),
    ("SBI General Insurance Co. Ltd", "Standard Plan", "Cashless coverage."),
    ("Star Health Insurance", "Cashless Optima & Red Carpet Plans", "100% cashless treatment across all network clinics, covers pre-existing diseases after 24 months, 10% co-payment for senior citizens."),
    ("Ericson Insurance TPA", "Standard Plan", "Cashless coverage."),
    ("Go Digit General Insurance Limited", "Standard Plan", "Cashless coverage."),
    ("Volo Health Insurance TPA Pvt Ltd", "Standard Plan", "Cashless coverage."),
    ("GIPSA", "Standard Plan", "Cashless coverage."),
    ("Care health insurance", "Standard Plan", "Cashless coverage.")
]

cur.executemany('INSERT INTO insurance (provider_name, plan_name, coverage_details) VALUES (?, ?, ?)', rows)
conn.commit()
conn.close()
print(f"Inserted {len(rows)} insurance rows into {DB_PATH}")
