// src/app/pages/categories/categories.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../../shared/header/header';
import { FirebaseService } from '../../services/firebase';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './categories.html'
})
export class CategoriesComponent {
  categories: { id: string; name: string; color: string }[] = [];
  newCategoryId = ''
  newCategoryName = '';
  newCategoryColor = '#cccccc';

  constructor(private firebase: FirebaseService) {
    this.firebase.getCategories((categories) => {
      this.categories = categories.map(c => ({
        id: c.id,
        name: c.name,
        color: c.color || '#cccccc'
      }));
    });
  }

  addCategory() {

    const id = this.newCategoryId.trim() || crypto.randomUUID();
    const name = this.newCategoryName.trim();
    const color = this.newCategoryColor || '#cccccc';

    if (!name) return;
    this.firebase.addCategory(id, name, color);
    
    this.newCategoryId = ''
    this.newCategoryName = '';
    this.newCategoryColor = '#cccccc';
  }

  updateCategory(category: { id: string; name: string; color: string }) {
    if (!category.name.trim()) return;
    this.firebase.updateCategory(category.id, category.name, category.color || '#cccccc');
  }

  deleteCategory(id: string) {
    this.firebase.deleteCategory(id);
  }
}
