import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:5000/api';

  // Toggle mock vs live API endpoints
  public useMockMode = true;

  // Mock Datasets
  private readonly mockServices = [
    { id: 1, name: 'In-Centre Dialysis', description: 'State-of-the-art hemodialysis treatments in a comfortable environment, supervised by experienced nephrologists.', eligibility: 'Patients diagnosed with ESRD or acute kidney injury.', contact_info: '+91 98765 43211' },
    { id: 2, name: 'Home Hemodialysis', description: 'Get hemodialysis in the comfort of your home with our specialized home dialysis setup and certified technicians.', eligibility: 'Physician approval and home utility compliance.', contact_info: '+91 98765 43212' },
    { id: 3, name: 'Dialysis On Call', description: 'Emergency and on-call dialysis services for patients requiring immediate assistance at partner hospitals.', eligibility: 'Requires referral and medical clearance.', contact_info: '+91 98765 43213' },
    { id: 4, name: 'Dialysis On Wheels', description: 'Mobile dialysis units that bring treatment to your doorstep or neighborhood.', eligibility: 'Open to stable patients with scheduling window availability.', contact_info: '+91 98765 43214' },
    { id: 5, name: 'Holiday Dialysis', description: 'Seamless dialysis support while traveling or vacationing. Book your sessions at any of our network locations.', eligibility: 'Advance booking of at least 7 days required.', contact_info: '+91 98765 43215' }
  ];

  private readonly mockClinics = [
    { id: 1, name: 'NephroPlus Greater Kailash', address: 'M-12, Main Market, Greater Kailash II', city: 'New Delhi', phone: '011-45678901' },
    { id: 2, name: 'NephroPlus Dwarka Sector 12', address: 'Plot 4, Sector 12 Dwarka', city: 'New Delhi', phone: '011-45678902' },
    { id: 3, name: 'NephroPlus Bandra West', address: '22, Hill Road, Bandra West', city: 'Mumbai', phone: '022-26458901' },
    { id: 4, name: 'NephroPlus Andheri East', address: '105, Metro Station Road, Andheri East', city: 'Mumbai', phone: '022-26458902' },
    { id: 5, name: 'NephroPlus Indiranagar', address: '789, 100 Feet Road, Indiranagar', city: 'Bengaluru', phone: '080-41258901' },
    { id: 6, name: 'NephroPlus Jayanagar 4th Block', address: '55, 9th Main Road, Jayanagar', city: 'Bengaluru', phone: '080-41258902' },
    { id: 7, name: 'NephroPlus Mylapore', address: '14, Luz Church Road, Mylapore', city: 'Chennai', phone: '044-24958901' },
    { id: 8, name: 'NephroPlus Jubilee Hills', address: 'Road No 36, Jubilee Hills', city: 'Hyderabad', phone: '040-23548901' },
    { id: 9, name: 'NephroPlus Gachibowli', address: 'Kondapur Main Road, Gachibowli', city: 'Hyderabad', phone: '040-23548902' },
    { id: 10, name: 'NephroPlus Koregaon Park', address: 'Lane 7, Koregaon Park', city: 'Pune', phone: '020-26158901' }
  ];

  private readonly mockInsurance = [
    { id: 1, provider_name: 'Star Health Insurance', plan_name: 'Cashless Optima & Red Carpet Plans', coverage_details: '100% cashless treatment across all network clinics, covers pre-existing diseases after 24 months, 10% co-payment for senior citizens.' },
    { id: 2, provider_name: 'Medi Assist Insurance TPA Pvt. Ltd', plan_name: 'Standard corporate plan', coverage_details: 'Cashless coverage for hemodialysis sessions, subject to corporate capping rules.' },
    { id: 3, provider_name: 'FHPL TPA Limited', plan_name: 'Family Floater Plan', coverage_details: 'Covers up to 90% of dialysis charges. Pre-authorization required 48 hours prior.' },
    { id: 4, provider_name: 'ICICI Lombard Health Care', plan_name: 'Complete Health Insurance', coverage_details: 'Cashless coverage for OPD and day-care procedures including dialysis.' },
    { id: 5, provider_name: 'HDFC Ergo General Insurance co ltd', plan_name: 'Optima Restore', coverage_details: 'Cashless treatment. Restores coverage amount if exhausted during treatment.' },
    { id: 6, provider_name: 'Care Health Insurance', plan_name: 'Care Plus Plan', coverage_details: 'Covers all day-care treatments with no sub-limits on dialysis room charges.' },
    { id: 7, provider_name: 'Niva Bupa Health Insurance', plan_name: 'ReAssure 2.0', coverage_details: 'Cashless hospitalization and day-care dialysis sessions. Lock-in premium benefits.' }
  ];

  private readonly mockJobs = [
    { id: 1, title: 'Consultant Nephrologist', department: 'Clinical Nephrology', description: 'Diagnose and treat patients with kidney diseases, supervise dialysis therapy, and consult on inpatient kidney care.', eligibility: 'DM/DNB in Nephrology with 2+ years of experience.', application_link: 'https://nephroplus.com/careers/nephrologist' },
    { id: 2, title: 'Senior Dialysis Technician', department: 'Dialysis Services', description: 'Prepare dialysis machine parameters, monitor patient vitals during treatments, and maintain sterilisation standards.', eligibility: 'Diploma in Dialysis Technology with 3+ years experience.', application_link: 'https://nephroplus.com/careers/dialysis-tech' },
    { id: 3, title: 'Center Manager / Administrator', department: 'Operations', description: 'Oversee daily administrative operations of the dialysis center, handle patient billing, and manage nursing/technical staff.', eligibility: 'MBA in Healthcare/Hospital Admin with 5+ years experience.', application_link: 'https://nephroplus.com/careers/center-manager' }
  ];

  private readonly mockFaqs = [
    { question: 'What are your opening hours?', answer: 'Most of our clinics are open Monday through Saturday from 6:00 AM to 10:00 PM. Emergency dialysis support is available 24/7 at select partner hospital locations.', category: 'General' },
    { question: 'How do I schedule an appointment?', answer: 'You can book an appointment by selecting the "Find a Clinic" option, choosing your city, and filling out the callback form. Alternatively, call our central support desk at +91 1800-123-4567.', category: 'Scheduling' },
    { question: 'Do you offer telehealth services?', answer: 'Yes! We offer teleconsultations with senior nephrologists and certified renal dieticians. You can schedule virtual follow-ups through our website or mobile app.', category: 'Telehealth' },
    { question: 'How can I get my test results?', answer: 'Test results are uploaded to our secure Patient Portal within 24-48 hours. You will receive an SMS notification with a download link once they are finalized.', category: 'Results' }
  ];

  private matchMockFaq(query: string): any {
    const userTokens = new Set(query.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/));
    const stopWords = new Set(['the', 'a', 'an', 'to', 'for', 'in', 'of', 'on', 'at', 'by', 'how', 'what', 'where', 'do', 'i', 'you', 'is', 'are', 'can', 'about', 'your', 'my']);
    const userFiltered = new Set([...userTokens].filter(x => !stopWords.has(x)));
    
    if (userFiltered.size === 0) return null;

    let bestMatch = null;
    let highestScore = 0;

    for (const faq of this.mockFaqs) {
      const faqTokens = new Set(faq.question.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/));
      const faqFiltered = new Set([...faqTokens].filter(x => !stopWords.has(x)));

      const intersection = new Set([...userFiltered].filter(x => faqFiltered.has(x)));
      const union = new Set([...userFiltered, ...faqFiltered]);
      
      const score = intersection.size / union.size;
      if (score > highestScore) {
        highestScore = score;
        bestMatch = faq;
      }
    }

    if (highestScore >= 0.15) {
      return bestMatch;
    }
    return null;
  }

  private containsMedicalQueries(text: string): boolean {
    const medicalKeywords = [
      /\bpain\b/, /\bchest\b/, /\bsymptom/, /\bdisease/, /\bdiagnos/,
      /\bcure\b/, /\bmedicine\b/, /\bdrug\b/, /\bheart attack\b/,
      /\bstroke\b/, /\bbreath/, /\bbleed/, /\binjur/, /\bsick\b/,
      /\bfever\b/, /\bcough\b/, /\bheadache\b/, /\bprescri/, /\bcancer\b/
    ];
    const textLower = text.toLowerCase();
    return medicalKeywords.some(pattern => pattern.test(textLower));
  }

  getServices(): Observable<any[]> {
    if (this.useMockMode) {
      return of(this.mockServices).pipe(delay(500));
    }
    return this.http.get<any>(`${this.baseUrl}/services`).pipe(
      map(res => res && res.result ? res.result : [])
    );
  }

  getClinics(city?: string): Observable<any[]> {
    if (this.useMockMode) {
      let clinics = this.mockClinics;
      if (city) {
        const cleanCity = city.trim().toLowerCase();
        clinics = clinics.filter(c => c.city.toLowerCase().includes(cleanCity));
      }
      return of(clinics).pipe(delay(500));
    }
    let params = new HttpParams();
    if (city) {
      params = params.set('city', city);
    }
    return this.http.get<any[]>(`${this.baseUrl}/clinics`, { params });
  }

  getInsurance(query?: string): Observable<any[]> {
    if (this.useMockMode) {
      let insurance = this.mockInsurance;
      if (query) {
        const cleanQuery = query.trim().toLowerCase();
        insurance = insurance.filter(ins => 
          ins.provider_name.toLowerCase().includes(cleanQuery) || 
          ins.plan_name.toLowerCase().includes(cleanQuery)
        );
      }
      return of(insurance).pipe(delay(500));
    }
    let params = new HttpParams();
    if (query) {
      params = params.set('query', query);
    }
    return this.http.get<any[]>(`${this.baseUrl}/insurance`, { params });
  }

  getJobs(): Observable<any[]> {
    if (this.useMockMode) {
      return of(this.mockJobs).pipe(delay(500));
    }
    return this.http.get<any[]>(`${this.baseUrl}/jobs`);
  }

  submitFeedback(name: string, email: string, phone: string, feedback: string): Observable<any> {
    if (this.useMockMode) {
      console.log('Mock Feedback Submitted:', { name, email, phone, feedback });
      return of({ success: true, message: "Feedback submitted successfully." }).pipe(delay(500));
    }
    return this.http.post<any>(`${this.baseUrl}/feedback`, {
      name,
      email,
      phone,
      feedback
    });
  }

  submitContact(name: string, phone: string, requestType: 'clinic' | 'service'): Observable<any> {
    if (this.useMockMode) {
      console.log('Mock Contact Info Submitted:', { name, phone, requestType });
      return of({ success: true, message: "Contact details submitted successfully." }).pipe(delay(500));
    }
    return this.http.post<any>(`${this.baseUrl}/contact`, {
      name,
      phone,
      request_type: requestType
    });
  }

  sendMessage(message: string): Observable<any> {
    if (this.useMockMode) {
      if (this.containsMedicalQueries(message)) {
        return of({
          response: "I am an AI assistant designed to help with general questions and administrative information. I am not a physician and cannot provide medical advice, diagnoses, or treatment suggestions.\n\n🚨 **If you are experiencing a medical emergency, please call 911 or visit the nearest emergency room immediately.**",
          is_medical_disclaimer: true,
          quick_access: ["services", "clinics", "insurance", "jobs", "feedback"]
        }).pipe(delay(500));
      }
      const match = this.matchMockFaq(message);
      if (match) {
        return of({
          response: match.answer,
          faq_category: match.category,
          matched_question: match.question
        }).pipe(delay(500));
      }
      return of({
        response: "I'm sorry, I couldn't find a direct answer to that question. I can assist you with general clinic information, services, careers, and insurance providers.\n\nWould you like to try one of our quick action options below?",
        suggest_quick_actions: true
      }).pipe(delay(500));
    }
    return this.http.post<any>(`${this.baseUrl}/chat`, { message });
  }
}
