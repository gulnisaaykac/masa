
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { ActivatedRoute} from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { MaterialApiService } from '../../services/material-api';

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

interface GenerateResponse {
  materialId: number;
  studyPackId: number;
  status: string;
  promptVersion: string;
  truncated: boolean;
}

interface StudyPackResponse {
  id: number;
  materialId: number;
  promptVersion: string;
  summary: string;
  createdAt: string;
  terms: {
    id: number;
    word: string;
    definition: string;
  }[];
  cards: {
    id: number;
    front: string;
    back: string;
  }[];
  questions: {
    id: number;
    text: string;
    choices: string[];
    correctChoice: string;
    explanation: string;
  }[];
}

@Component({
  selector: 'app-pack',
  standalone: true,
  templateUrl: './pack.html',
  styleUrl: './pack.scss',
  imports: [CommonModule],
})
export class Pack implements OnInit {
  materialId: number | null = null;
  studyPackId: number | null = null;

  material: { name: string } | null = null;

  isMaterialLoading = true;
  materialError = '';
  isTruncated = false;

  summary = '';

  terms: Term[] = [];
  cards: FlashCard[] = [];
  questions: QuizQuestion[] = [];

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

  constructor(
    private route: ActivatedRoute,
    private materialApi: MaterialApiService,
    private cdr: ChangeDetectorRef,
    private location: Location
  ) {}

  ngOnInit() {
    const id = Number(
      this.route.snapshot.paramMap.get('materialId')
    );

    if (!Number.isInteger(id) || id <= 0) {
      this.materialError = 'Geçersiz PDF ID.';
      this.isMaterialLoading = false;
      return;
    }

    this.materialId = id;
    this.material = { name: `PDF #${id}` };

    this.loadStudyPack();
  }

  goBack() {
    this.location.back();
  }

  async loadStudyPack() {
    if (!this.materialId) return;

    this.isMaterialLoading = true;
    this.materialError = '';

    try {
      // 1. Backend'den StudyPack oluştur.
      const generated: GenerateResponse =
        await this.materialApi.generateStudyPack(this.materialId);

      this.studyPackId = generated.studyPackId;
      this.isTruncated = generated.truncated;

      if (!this.studyPackId) {
        throw new Error('StudyPack ID alınamadı.');
      }

      // 2. Oluşturulan StudyPack'i getir.
      const pack: StudyPackResponse =
        await this.materialApi.getStudyPack(this.studyPackId);

      // 3. Gerçek API verilerini HTML değişkenlerine aktar.
      this.summary = pack.summary ?? '';

      this.terms = (pack.terms ?? []).map(term => ({
        title: term.word ?? '',
        description: term.definition ?? ''
      }));

      this.cards = (pack.cards ?? []).map(card => ({
        front: card.front ?? '',
        back: card.back ?? ''
      }));

      this.questions = (pack.questions ?? []).map(question => ({
        question: question.text ?? '',
        options: question.choices ?? [],
        correctAnswer: this.convertCorrectChoice(
          question.correctChoice
        ),
        explanation: question.explanation ?? ''
      }));

    } catch (error) {
      console.error('StudyPack yükleme hatası:', error);

      this.materialError =
        error instanceof Error
          ? error.message
          : 'Çalışma paketi oluşturulamadı.';
    } finally {
      this.isMaterialLoading = false;
      this.cdr.detectChanges();
    }
  }

  // A, B, C, D değerlerini 0, 1, 2, 3 indekslerine çevirir.
  private convertCorrectChoice(choice: string): number {
    const index = ['A', 'B', 'C', 'D'].indexOf(
      choice?.trim().toUpperCase()
    );

    return index;
  }

  get currentCard(): FlashCard | undefined {
    return this.cards[this.activeCardIndex];
  }

  get currentQuestion(): QuizQuestion | undefined {
    return this.questions[this.activeQuestionIndex];
  }

  get quizProgress(): number {
    if (this.questions.length === 0) return 0;

    return (
      ((this.activeQuestionIndex + 1) / this.questions.length) * 100
    );
  }

  get quizPercentage(): number {
    if (this.questions.length === 0) return 0;

    return Math.round(
      (this.score / this.questions.length) * 100
    );
  }

  get isQuizValid(): boolean {
    return (
      this.questions.length > 0 &&
      this.questions.every(question =>
        question.question.trim().length > 0 &&
        question.options.length >= 2 &&
        question.correctAnswer >= 0 &&
        question.correctAnswer < question.options.length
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
    if (
      this.selectedAnswer === null ||
      this.answerChecked
    ) return;

    this.answerChecked = true;

    if (
      this.selectedAnswer ===
      this.currentQuestion?.correctAnswer
    ) {
      this.score++;
    }

    this.cdr.detectChanges();
  }

  nextQuestion() {
    if (!this.answerChecked) return;

    if (
      this.activeQuestionIndex <
      this.questions.length - 1
    ) {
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
