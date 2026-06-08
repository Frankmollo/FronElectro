import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GlobalSearchService } from '../../core/global-search.service';

interface ChatMessage {
  role: 'user' | 'ia';
  content: string;
  timestamp: Date;
}

@Component({
  selector: 'app-chat-ia',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-ia.component.html',
  styleUrls: ['./chat-ia.component.css']
})
export class ChatIaComponent implements OnInit, AfterViewChecked {
  @ViewChild('scrollMe') private myScrollContainer!: ElementRef;

  isOpen = false;
  isLoading = false;
  userInput = '';
  messages: ChatMessage[] = [];

  selectedCategory: 'none' | 'hurtos' | 'empresarial' = 'none';

  queriesHurtos = [
    "Redacta un Acta de Infracción",
    "Redacta un Reporte de Anomalía Técnica",
    "Redacta un Aviso de Cobro Pre-Legal",
    "Redacta un Dictamen Jurídico Interno"
  ];

  queriesEmpresarial = [
    "¿Cuántos medidores inactivos hay registrados?",
    "¿Qué clientes tienen medidores inactivos?",
    "Muestra los detalles del medidor US-111",
    "Hazme un resumen de los clientes registrados"
  ];

  get currentSuggestions() {
    if (this.selectedCategory === 'hurtos') return this.queriesHurtos;
    if (this.selectedCategory === 'empresarial') return this.queriesEmpresarial;
    return [];
  }

  useSuggestion(query: string) {
    this.userInput = query;
    this.sendMessage();
  }

  constructor(private searchService: GlobalSearchService) {}

  ngOnInit() {
    // Mensaje de bienvenida inicial
    this.messages.push({
      role: 'ia',
      content: '¡Hola! Soy tu asistente inteligente. Puedes preguntarme sobre clientes, medidores y estados. ¿En qué te ayudo hoy?',
      timestamp: new Date()
    });

    // Escuchar el evento del menú lateral
    this.searchService.toggleChat$.subscribe(() => {
      if (!this.isOpen) {
        this.toggleChat();
      }
    });
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  toggleChat() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      setTimeout(() => this.scrollToBottom(), 100);
    }
  }

  nuevoChat() {
    this.messages = [{
      role: 'ia',
      content: '¡Hola! Soy tu asistente inteligente. Puedes preguntarme sobre clientes, medidores y estados. ¿En qué te ayudo hoy?',
      timestamp: new Date()
    }];
    this.selectedCategory = 'none';
    this.userInput = '';
    this.isLoading = false;
  }

  sendMessage() {
    if (!this.userInput || this.userInput.trim() === '') return;

    const query = this.userInput.trim();
    
    // Add user message
    this.messages.push({
      role: 'user',
      content: query,
      timestamp: new Date()
    });
    
    this.userInput = '';
    this.isLoading = true;

    // Call Gemini API through GraphQL Service
    this.searchService.preguntarCopiloto(query).subscribe({
      next: (response) => {
        this.messages.push({
          role: 'ia',
          content: response,
          timestamp: new Date()
        });
        this.isLoading = false;
      },
      error: (err) => {
        this.messages.push({
          role: 'ia',
          content: 'Ups, parece que mi conexión falló o la clave API no es válida. Revisa los logs del servidor.',
          timestamp: new Date()
        });
        this.isLoading = false;
      }
    });
  }

  scrollToBottom(): void {
    try {
      if (this.myScrollContainer) {
        this.myScrollContainer.nativeElement.scrollTop = this.myScrollContainer.nativeElement.scrollHeight;
      }
    } catch(err) { }
  }
}
