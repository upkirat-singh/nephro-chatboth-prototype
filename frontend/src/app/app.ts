import { Component, signal, inject, ElementRef, ViewChild, AfterViewChecked, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from './chat.service';

interface Message {
  sender: 'user' | 'bot' | 'system';
  text: string;
  timestamp: Date;
  type: 'text' | 'services' | 'clinics' | 'insurance' | 'jobs' | 'feedback_form' | 'disclaimer' | 'contact_form' | 'welcome_options' | 'services_select';
  data?: any;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements AfterViewChecked, OnInit {
  private readonly chatService = inject(ChatService);

  // Dynamic clinic cities list
  clinicCities = signal<string[]>([]);

  ngOnInit() {
    this.loadClinicCities();
  }

  loadClinicCities() {
    this.chatService.getClinics().subscribe({
      next: (clinics) => {
        const cities = Array.from(new Set(clinics.map(c => c.city)));
        cities.sort();
        this.clinicCities.set(cities);
      },
      error: () => {
        // Safe fallbacks
        this.clinicCities.set(['New Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Hyderabad', 'Pune']);
      }
    });
  }

  @ViewChild('messageContainer') private messageContainer!: ElementRef;

  // Chat window state (open/close)
  isOpen = signal(true);

  // User input message binding
  userInput = signal('');

  // Loading indicator for API calls
  isLoading = signal(false);

  // Current active sub-flow state
  currentFlow = signal<'welcome' | 'services' | 'clinics' | 'insurance' | 'jobs' | 'feedback' | 'chat'>('welcome');

  // Interactive inline inputs for specific flows
  clinicCityInput = signal('');
  insuranceQueryInput = signal('');

  // Interactive feedback form model
  feedbackModel = {
    name: '',
    email: '',
    phone: '',
    feedback: ''
  };



  collapseQuickActions = signal(false);
  toggleQuickActions() {
    this.collapseQuickActions.update(v => !v);
  }

  // Interactive contact form model
  contactModel = {
    name: '',
    phone: ''
  };

  contactRequestType = signal<'clinic' | 'service'>('clinic');

  // Pre-populated suggestions for quick clicks
  quickActions = [
    { label: ' Medical Services', action: 'services' },
    { label: ' Find a Clinic', action: 'clinics' },
    { label: ' Insurance Info', action: 'insurance' },
    { label: ' Career Openings', action: 'jobs' },
    { label: ' Give Feedback', action: 'feedback' },
    { label: ' Ask a Question', action: 'chat' }
  ];

  // Conversation history
  messages = signal<Message[]>([
    {
      sender: 'bot',
      text: 'Hello! Welcome to NephroPlus Help Desk. I am your automated assistant. How can I help you today?',
      timestamp: new Date(),
      type: 'text'
    },
    {
      sender: 'bot',
      text: 'Please select an option.',
      timestamp: new Date(),
      type: 'welcome_options'
    }
  ]);

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  toggleChat() {
    this.isOpen.update(val => !val);
  }

  scrollToBottom(): void {
    try {
      this.messageContainer.nativeElement.scrollTop = this.messageContainer.nativeElement.scrollHeight;
    } catch (err) {
      // Container not rendered yet
    }
  }

  // Handle welcome quick action selections
  addMessage(sender: 'user' | 'bot' | 'system', text: string, type: Message['type'], data?: any) {
    this.messages.update(msgs => [
      ...msgs,
      { sender, text, timestamp: new Date(), type, data }
    ]);
  }

  // Handle quick action selections and flow navigation
  triggerFlow(flow: string) {
    // Ensure quick actions panel is expanded when a new flow starts
    this.collapseQuickActions.set(false);

    switch (flow) {
      case 'services':
        this.currentFlow.set('services');
        this.addMessage('user', 'Show available Medical Services', 'text');
        this.fetchServices();
        break;

      case 'clinics':
        this.currentFlow.set('clinics');
        this.addMessage('user', 'Help me Find a Clinic', 'text');
        this.addMessage('bot', 'Which city would you like to search for?', 'text');
        break;

      case 'insurance':
        this.currentFlow.set('insurance');
        this.addMessage('user', 'Check accepted Insurance Providers', 'text');
        this.fetchAllInsurance();
        break;

      case 'jobs':
        this.currentFlow.set('jobs');
        this.addMessage('user', 'View active Career Openings', 'text');
        this.fetchJobs();
        break;

      case 'feedback':
        this.currentFlow.set('feedback');
        this.addMessage('user', 'I would like to Give Feedback', 'text');
        this.messages.update(msgs => [
          ...msgs,
          {
            sender: 'bot',
            text: 'We value your input! Please fill out this short feedback form to help us improve.',
            timestamp: new Date(),
            type: 'feedback_form'
          }
        ]);
        break;

      case 'chat':
        this.currentFlow.set('chat');
        this.addMessage('user', 'I have a custom FAQ question', 'text');
        this.addMessage('bot', `I am ready! Ask me anything about our opening hours, scheduling, telehealth, or test results.\n\n*(Note: I cannot provide medical diagnoses or clinical advice).*`, 'text');
        break;

      default:
        // Fallback to welcome flow if an unknown action is received
        this.currentFlow.set('welcome');
        break;
    }
  }

  resetToWelcome() {
    this.currentFlow.set('welcome');
    this.addMessage('bot', 'Is there anything else I can help you with? Select an option below to start a new flow.', 'text');
  }

  restartChat() {
    this.currentFlow.set('welcome');
    this.collapseQuickActions.set(false);
    this.messages.set([
      {
        sender: 'bot',
        text: 'Hello! Welcome to NephroPlus Help Desk. I am your automated assistant. How can I help you today?',
        timestamp: new Date(),
        type: 'text'
      },
      {
        sender: 'bot',
        text: 'Please select an option.',
        timestamp: new Date(),
        type: 'welcome_options'
      }
    ]);
  }

  // API Call: Fetch services
  fetchServices() {
    this.isLoading.set(true);
    this.chatService.getServices().subscribe({
      next: (services) => {
        this.messages.update(msgs => [
          ...msgs,
          {
            sender: 'bot',
            text: 'Which service would you like to know more about?',
            timestamp: new Date(),
            type: 'text'
          },
          {
            sender: 'bot',
            text: 'Select a service.',
            timestamp: new Date(),
            type: 'services_select',
            data: services
          }
        ]);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.addMessage('bot', 'I encountered an error retrieving services. Please try again in a few moments.', 'text');
        this.isLoading.set(false);
      }
    });
  }

  selectService(service: any) {
    this.addMessage('user', service.name, 'text');
    this.isLoading.set(true);
    
    // Simulate slight network delay
    setTimeout(() => {
      this.messages.update(msgs => [
        ...msgs,
        {
          sender: 'bot',
          text: `Here is the information about ${service.name}:`,
          timestamp: new Date(),
          type: 'services',
          data: [service]
        },
        {
          sender: 'bot',
          text: 'Please provide your contact details so our support team can follow up with you immediately regarding these services.',
          timestamp: new Date(),
          type: 'contact_form'
        }
      ]);
      this.contactRequestType.set('service');
      this.isLoading.set(false);
    }, 500);
  }

  // API Call: Search Clinics by City
  searchClinics(city: string) {
    if (!city.trim()) return;
    this.addMessage('user', `Search clinics in "${city}"`, 'text');
    this.isLoading.set(true);

    this.chatService.getClinics(city).subscribe({
      next: (clinics) => {
        if (clinics.length === 0) {
          this.addMessage('bot', `I couldn't find any clinics in "${city}".`, 'text');
        } else {
          this.messages.update(msgs => [
            ...msgs,
            {
              sender: 'bot',
              text: `Here are the clinics we found in ${city}:`,
              timestamp: new Date(),
              type: 'clinics',
              data: clinics
            },
            {
              sender: 'bot',
              text: 'Please provide your contact details so our support team can follow up with you immediately regarding our clinics.',
              timestamp: new Date(),
              type: 'contact_form'
            }
          ]);
          this.contactRequestType.set('clinic');
        }
        this.clinicCityInput.set('');
        this.clinicCities.set([]);
        this.isLoading.set(false);
      },
      error: () => {
        this.addMessage('bot', 'Error searching for clinics. Please try again.', 'text');
        this.isLoading.set(false);
      }
    });
  }

  // API Call: Fetch all insurance providers (no query)
  fetchAllInsurance() {
    this.isLoading.set(true);
    this.chatService.getInsurance().subscribe({
      next: (plans) => {
        if (plans.length === 0) {
          this.addMessage('bot', 'We currently have no partnered insurance providers.', 'text');
        } else {
          this.messages.update(msgs => [
            ...msgs,
            {
              sender: 'bot',
              text: 'Here are the insurance providers we accept:',
              timestamp: new Date(),
              type: 'insurance',
              data: plans
            }
          ]);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.addMessage('bot', 'Error retrieving insurance information. Please try again.', 'text');
        this.isLoading.set(false);
      }
    });
  }

  // Search for insurance providers matching a query
  searchInsurance(query: string) {
    if (!query.trim()) {
      this.fetchAllInsurance();
      return;
    }
    this.addMessage('user', `Search insurance: "${query}"`, 'text');
    this.isLoading.set(true);

    this.chatService.getInsurance(query).subscribe({
      next: (plans) => {
        if (plans.length === 0) {
          this.addMessage('bot', `I couldn't find any partnered insurance matching "${query}".`, 'text');
        } else {
          this.messages.update(msgs => [
            ...msgs,
            {
              sender: 'bot',
              text: `Here are the insurance providers matching "${query}":`,
              timestamp: new Date(),
              type: 'insurance',
              data: plans
            }
          ]);
        }
        this.insuranceQueryInput.set('');
        this.isLoading.set(false);
      },
      error: () => {
        this.addMessage('bot', 'Error searching for insurance. Please try again.', 'text');
        this.isLoading.set(false);
      }
    });
  }

  // API Call: Fetch Jobs
  fetchJobs() {
    this.isLoading.set(true);
    this.chatService.getJobs().subscribe({
      next: (jobs) => {
        this.messages.update(msgs => [
          ...msgs,
          {
            sender: 'bot',
            text: 'We are currently hiring! Here are our open positions and application portals:',
            timestamp: new Date(),
            type: 'jobs',
            data: jobs
          }
        ]);
        this.isLoading.set(false);
      },
      error: () => {
        this.addMessage('bot', 'Error retrieving career opportunities. Please try again.', 'text');
        this.isLoading.set(false);
      }
    });
  }

  // API Call: Submit Feedback
  submitFeedback() {
    const { name, email, phone, feedback } = this.feedbackModel;
    if (!name.trim() || !email.trim() || !feedback.trim()) return;

    this.isLoading.set(true);
    this.chatService.submitFeedback(name, email, phone, feedback).subscribe({
      next: (res) => {
        this.addMessage('bot', `Thank you for your feedback, ${name}! It has been successfully saved to our system. Our patient experience team reads every submission!`, 'text');
        this.feedbackModel = { name: '', email: '', phone: '', feedback: '' };
        this.currentFlow.set('welcome');
        this.isLoading.set(false);
      },
      error: (err) => {
        const errMsg = err.error?.error || 'Unable to submit feedback at this time. Please check your inputs.';
        this.addMessage('bot', `⚠️ Submission Failed: ${errMsg}`, 'text');
        this.isLoading.set(false);
      }
    });
  }

  // API Call: Submit Contact Inquiries
  submitContact() {
    const { name, phone } = this.contactModel;
    if (!name.trim() || !phone.trim()) return;

    this.isLoading.set(true);
    const reqType = this.contactRequestType();

    this.chatService.submitContact(name, phone, reqType).subscribe({
      next: (res) => {
        this.addMessage('bot', `Thank you, ${name}! Your contact details have been successfully shared with our care support team. We will reach out to you at ${phone} shortly.`, 'text');
        this.contactModel = { name: '', phone: '' };
        this.currentFlow.set('welcome');
        this.isLoading.set(false);
      },
      error: (err) => {
        const errMsg = err.error?.error || 'Unable to submit contact information at this time. Please check your inputs.';
        this.addMessage('bot', `⚠️ Submission Failed: ${errMsg}`, 'text');
        this.isLoading.set(false);
      }
    });
  }

  // API Call: Conversational FAQ / AI Chat
  sendCustomQuestion() {
    const question = this.userInput().trim();
    if (!question) return;

    this.addMessage('user', question, 'text');
    this.userInput.set('');
    this.isLoading.set(true);

    this.chatService.sendMessage(question).subscribe({
      next: (res) => {
        if (res.is_medical_disclaimer) {
          this.messages.update(msgs => [
            ...msgs,
            {
              sender: 'bot',
              text: res.response,
              timestamp: new Date(),
              type: 'disclaimer'
            }
          ]);
        } else {
          this.addMessage('bot', res.response, 'text');
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        if (err.status === 429) {
          this.addMessage('bot', '⚠️ Rate Limit Exceeded You are sending messages too quickly. Please wait a few seconds before trying again.', 'text');
        } else {
          this.addMessage('bot', 'Sorry, I had trouble reaching the server. Please check your network connection.', 'text');
        }
        this.isLoading.set(false);
      }
    });
  }

  // Submit on Enter key for text box
  handleInputKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      if (this.currentFlow() === 'clinics') {
        this.searchClinics(this.clinicCityInput());
      } else if (this.currentFlow() === 'insurance') {
        this.searchInsurance(this.insuranceQueryInput());
      } else {
        this.sendCustomQuestion();
      }
    }
  }

}
