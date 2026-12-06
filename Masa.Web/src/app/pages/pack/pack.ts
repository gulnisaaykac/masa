
import { MaterialService, StudyMaterial } from '../../services/material';
import { Component, ChangeDetectorRef } from '@angular/core';
import { PdfReaderService } from '../../services/pdf-reader';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule, Location } from '@angular/common';

interface Term {
  title: string;
  description: string;
}

interface FlashCard {
  front: string;
  back: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

@Component({
  selector: 'app-pack',
  standalone: true,
  templateUrl: './pack.html',
  styleUrl: './pack.scss',
  imports: [CommonModule],
})
export class Pack {
  materialId: string | null = null;
  material: StudyMaterial | null = null;
  isMaterialLoading = true;
  materialError = '';
  extractedText = '';

  constructor(
    private route: ActivatedRoute,
    private materialService: MaterialService,
    private cdr: ChangeDetectorRef,
    private pdfReader: PdfReaderService,
    private location: Location,
  ) {
    this.materialId = this.route.snapshot.paramMap.get('materialId');
    this.loadMaterial();
  }

  goBack() {
    this.location.back();
  }

  async loadMaterial() {
    if (!this.materialId) {
      this.materialError = 'PDF ID bulunamadı.';
      this.isMaterialLoading = false;
      return;
    }

    const id = Number(this.materialId);

    if (isNaN(id)) {
      this.materialError = 'Geçersiz PDF ID.';
      this.isMaterialLoading = false;
      return;
    }

    try {
      this.material = (await this.materialService.getMaterialById(id)) ?? null;

      if (!this.material) {
        this.materialError = 'PDF kaydı bulunamadı.';
      } else {
        this.extractedText = await this.pdfReader.extractText(this.material.file);

        if (!this.extractedText) {
          this.materialError = 'PDF içerisinde okunabilir metin bulunamadı.';
        }
      }
    } catch (error) {
      console.error('PDF metin çıkarma hatası:', error);
      this.materialError = 'PDF okunurken hata oluştu.';
    } finally {
      this.isMaterialLoading = false;
      this.cdr.detectChanges();
    }
  }

  summary =
    'Bu alanda yüklenen PDF içeriğinin özeti gösterilecektir. API bağlantısı yapıldığında özet otomatik olarak oluşturulacaktır.';

  terms: Term[] = [
    {
      title: 'Örnek kavram',
      description: 'Bu alanda kavramın açıklaması yer alacak.',
    },
    {
      title: 'Örnek kavram 2',
      description: 'Bu alanda ikinci kavramın açıklaması yer alacak.',
    },
  ];

  cards: FlashCard[] = [
    { front: 'Örnek soru', back: 'Örnek cevap' },
    { front: 'İkinci örnek soru', back: 'İkinci örnek cevap' },
  ];

  questions: QuizQuestion[] = [
    {
      question: 'Örnek soru: Angular hangi dili kullanır?',
      options: ['Python', 'TypeScript', 'C', 'Java'],
      correctAnswer: 1,
      explanation: 'Angular uygulamalarında temel olarak TypeScript kullanılır.',
    },
  ];

  activeCardIndex = 0;
  knownCount = 0;
  againCount = 0;
  isFinished = false;
  showCardBack = false;

  activeQuestionIndex = 0;
  selectedAnswer: number | null = null;
  answerChecked = false;
  score = 0;
  quizFinished = false;

  get currentCard(): FlashCard | undefined {
    return this.cards[this.activeCardIndex];
  }

  get currentQuestion(): QuizQuestion | undefined {
    return this.questions[this.activeQuestionIndex];
  }

  get quizProgress(): number {
    if (this.questions.length === 0) return 0;

    return ((this.activeQuestionIndex + 1) / this.questions.length) * 100;
  }

  get quizPercentage(): number {
    if (this.questions.length === 0) return 0;

    return Math.round((this.score / this.questions.length) * 100);
  }

  get isQuizValid(): boolean {
    return (
      this.questions.length > 0 &&
      this.questions.every(
        (question) =>
          question.question.trim().length > 0 &&
          question.options.length >= 2 &&
          question.correctAnswer >= 0 &&
          question.correctAnswer < question.options.length,
      )
    );
  }

  flipCard() {
    this.showCardBack = !this.showCardBack;
    this.cdr.detectChanges();
  }

  reviewCard(known: boolean) {
    if (!this.showCardBack || this.isFinished) return;

    if (known) {
      this.knownCount++;
    } else {
      this.againCount++;
    }

    this.activeCardIndex++;
    this.showCardBack = false;

    if (this.activeCardIndex >= this.cards.length) {
      this.isFinished = true;
    }

    this.cdr.detectChanges();
  }

  restartCards() {
    this.activeCardIndex = 0;
    this.showCardBack = false;
    this.knownCount = 0;
    this.againCount = 0;
    this.isFinished = false;
    this.cdr.detectChanges();
  }

  selectAnswer(index: number) {
    if (this.answerChecked || this.quizFinished) return;

    this.selectedAnswer = index;
    this.cdr.detectChanges();
  }

  checkAnswer() {
    if (this.selectedAnswer === null || this.answerChecked) return;

    this.answerChecked = true;

    if (this.selectedAnswer === this.currentQuestion?.correctAnswer) {
      this.score++;
    }

    this.cdr.detectChanges();
  }

  nextQuestion() {
    if (!this.answerChecked) return;

    if (this.activeQuestionIndex < this.questions.length - 1) {
      this.activeQuestionIndex++;
      this.selectedAnswer = null;
      this.answerChecked = false;
    } else {
      this.quizFinished = true;
    }

    this.cdr.detectChanges();
  }

  restartQuiz() {
    this.activeQuestionIndex = 0;
    this.selectedAnswer = null;
    this.answerChecked = false;
    this.score = 0;
    this.quizFinished = false;
    this.cdr.detectChanges();
  }
}
