import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { MaterialApiService, StudyPackApiResponse } from '../../services/material-api';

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
export class Pack implements OnInit {
  private readonly materialId = signal<number | null>(null);

  readonly isLoading = signal(true);
  readonly packStatus = signal('Paket yükleniyor...');
  readonly materialError = signal('');
  readonly materialName = signal('');

  // Eski şablon / HMR uyumu (isMaterialLoading vs isLoading)
  get isMaterialLoading() {
    return this.isLoading();
  }

  readonly summary = signal('');
  readonly terms = signal<Term[]>([]);
  readonly cards = signal<FlashCard[]>([]);
  readonly questions = signal<QuizQuestion[]>([]);

  readonly activeCardIndex = signal(0);
  readonly knownCount = signal(0);
  readonly againCount = signal(0);
  readonly isFinished = signal(false);
  readonly showCardBack = signal(false);

  readonly activeQuestionIndex = signal(0);
  readonly selectedAnswer = signal<number | null>(null);
  readonly answerChecked = signal(false);
  readonly score = signal(0);
  readonly quizFinished = signal(false);

  readonly material = computed(() => {
    const name = this.materialName();
    return name ? { name } : null;
  });

  readonly currentCard = computed(() => this.cards()[this.activeCardIndex()]);
  readonly currentQuestion = computed(
    () => this.questions()[this.activeQuestionIndex()],
  );

  readonly quizProgress = computed(() => {
    const total = this.questions().length;
    if (total === 0) return 0;
    return ((this.activeQuestionIndex() + 1) / total) * 100;
  });

  readonly quizPercentage = computed(() => {
    const total = this.questions().length;
    if (total === 0) return 0;
    return Math.round((this.score() / total) * 100);
  });

  readonly isQuizValid = computed(() => {
    const list = this.questions();
    return (
      list.length > 0 &&
      list.every(
        question =>
          question.question.trim().length > 0 &&
          question.options.length >= 2 &&
          question.correctAnswer >= 0 &&
          question.correctAnswer < question.options.length,
      )
    );
  });

  constructor(
    private route: ActivatedRoute,
    private materialApi: MaterialApiService,
    private location: Location,
  ) {}

  ngOnInit() {
    const raw = this.route.snapshot.paramMap.get('materialId');
    const id = raw ? Number(raw) : NaN;
    this.materialId.set(Number.isFinite(id) ? id : null);
    void this.loadPack();
  }

  goBack() {
    this.location.back();
  }

  async loadPack() {
    const id = this.materialId();
    if (id === null) {
      this.materialError.set('PDF ID bulunamadı.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.materialError.set('');
    this.packStatus.set('Hazır paket aranıyor...');

    try {
      let pack: StudyPackApiResponse;

      try {
        pack = await this.materialApi.getStudyPackByMaterial(id);
        // Eski (kısa özet) paketleri yeni prompt ile yeniden üret.
        if (pack.promptVersion !== 'v5') {
          throw new Error('stale-pack');
        }
      } catch {
        this.packStatus.set('Paket Gemini ile hazırlanıyor... Bu biraz sürebilir.');
        const generated = await this.materialApi.generateStudyPack(id);
        pack = await this.materialApi.getStudyPack(generated.studyPackId);
      }

      this.applyPack(pack);
      this.packStatus.set('');
    } catch (error) {
      console.error('Paket yükleme hatası:', error);
      this.materialError.set(
        error instanceof Error
          ? error.message
          : 'Çalışma paketi oluşturulamadı.',
      );
      this.packStatus.set('');
    } finally {
      this.isLoading.set(false);
    }
  }

  private applyPack(pack: StudyPackApiResponse) {
    this.materialName.set(`Malzeme #${pack.materialId}`);
    this.summary.set(pack.summary);
    this.terms.set(
      pack.terms.map(t => ({
        title: t.word,
        description: t.definition,
      })),
    );
    this.cards.set(
      pack.cards.map(c => ({
        front: c.front,
        back: c.back,
      })),
    );
    this.questions.set(
      pack.questions.map(q => ({
        question: q.text,
        options: q.choices,
        correctAnswer: this.choiceIndex(q.correctChoice),
        explanation: q.explanation,
      })),
    );
    this.restartCards();
    this.restartQuiz();
  }

  private choiceIndex(choice: string): number {
    const map: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
    return map[choice?.toUpperCase()] ?? 0;
  }

  flipCard() {
    this.showCardBack.update(v => !v);
  }

  reviewCard(known: boolean) {
    if (!this.showCardBack() || this.isFinished()) return;

    if (known) this.knownCount.update(v => v + 1);
    else this.againCount.update(v => v + 1);

    this.activeCardIndex.update(v => v + 1);
    this.showCardBack.set(false);

    if (this.activeCardIndex() >= this.cards().length) {
      this.isFinished.set(true);
    }
  }

  restartCards() {
    this.activeCardIndex.set(0);
    this.showCardBack.set(false);
    this.knownCount.set(0);
    this.againCount.set(0);
    this.isFinished.set(false);
  }

  selectAnswer(index: number) {
    if (this.answerChecked() || this.quizFinished()) return;
    this.selectedAnswer.set(index);
  }

  checkAnswer() {
    if (this.selectedAnswer() === null || this.answerChecked()) return;
    this.answerChecked.set(true);
    if (this.selectedAnswer() === this.currentQuestion()?.correctAnswer) {
      this.score.update(v => v + 1);
    }
  }

  nextQuestion() {
    if (!this.answerChecked()) return;

    if (this.activeQuestionIndex() < this.questions().length - 1) {
      this.activeQuestionIndex.update(v => v + 1);
      this.selectedAnswer.set(null);
      this.answerChecked.set(false);
    } else {
      this.quizFinished.set(true);
    }
  }

  restartQuiz() {
    this.activeQuestionIndex.set(0);
    this.selectedAnswer.set(null);
    this.answerChecked.set(false);
    this.score.set(0);
    this.quizFinished.set(false);
  }
}
