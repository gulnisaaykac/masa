
import { CommonModule } from '@angular/common';
import { MaterialService, StudyMaterial } from '../../services/material';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';

interface FlashCard {
  front: string;
  back: string;
}

@Component({
  selector: 'app-cards',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cards.html',
  styleUrl: './cards.scss',
})
export class Cards implements OnInit {
  materials: StudyMaterial[] = [];
  selectedMaterialId: number | null = null;
  loadingMaterials = true;

  cards: FlashCard[] = [
    { front: 'CPU nedir?', back: 'Bilgisayarın temel işlem ve kontrol birimidir.' },
    { front: 'RAM nedir?', back: 'Bilgisayarın geçici belleğidir.' },
    { front: 'ROM nedir?', back: 'Kalıcı verileri saklayan bellek türüdür.' },
    { front: 'İşletim sistemi nedir?', back: 'Bilgisayarın donanım ve yazılım kaynaklarını yöneten sistem yazılımıdır.' },
    { front: 'Algoritma nedir?', back: 'Bir problemi çözmek için izlenen sıralı adımlardır.' },
    { front: 'Veritabanı nedir?', back: 'Verilerin düzenli biçimde saklandığı ve yönetildiği yapıdır.' },
    { front: 'HTML nedir?', back: 'Web sayfalarının yapısını oluşturmak için kullanılan işaretleme dilidir.' },
    { front: 'CSS nedir?', back: 'Web sayfalarının görünümünü düzenleyen stil dilidir.' },
    { front: 'Java nedir?', back: 'Nesne yönelimli bir programlama dilidir.' },
    { front: 'IP adresi nedir?', back: 'Bir ağdaki cihazı tanımlayan adres bilgisidir.' },
  ];

  activeCardIndex = 0;
  showCardBack = false;
  knownCount = 0;
  againCount = 0;
  isFinished = false;

 constructor(
  private materialService: MaterialService,
  private route: ActivatedRoute,
  private location: Location
) {}

  async ngOnInit() {
  try {
    this.materials = await this.materialService.getAllMaterials();

    const idParam = this.route.snapshot.queryParamMap.get('materialId');

    if (idParam) {
      const id = Number(idParam);

      const materialExists = this.materials.some(
        material => material.id === id
      );

      if (materialExists) {
        this.selectedMaterialId = id;
        this.restartCards();
      }
    }
  } catch (error) {
    console.error('PDF listesi alınamadı:', error);
  } finally {
    this.loadingMaterials = false;
  }
}

  selectMaterial(id: number) {
    this.selectedMaterialId = id;
    this.restartCards();
  }

  get selectedMaterial(): StudyMaterial | undefined {
    return this.materials.find(
      material => material.id === this.selectedMaterialId
    );
  }

  get currentCard(): FlashCard | undefined {
    return this.cards[this.activeCardIndex];
  }

  flipCard() {
    this.showCardBack = !this.showCardBack;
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
  }
  goBack() {
  this.location.back();
}

  restartCards() {
    this.activeCardIndex = 0;
    this.showCardBack = false;
    this.knownCount = 0;
    this.againCount = 0;
    this.isFinished = false;
  }
}

