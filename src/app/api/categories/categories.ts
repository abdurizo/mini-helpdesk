import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_URL } from '../../core/api-url';
import { Category } from '../tickets/ticket.model';

@Service()
export class Categories {
    private readonly http = inject(HttpClient)
    private readonly categories = `${inject(API_URL)}/categories`

    getAllCategories(){
        return this.http.get<Category[]>(this.categories)
    }
}
