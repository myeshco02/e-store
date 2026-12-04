import { Module } from '@nestjs/common';
import {
  CategoryRepository,
  Clock,
  ProductRepository,
} from './application/ports.js';
import { ProductCatalogService } from './application/product-catalog.service.js';
import {
  InMemoryCategoryRepository,
  InMemoryProductRepository,
  SystemClock,
} from './infrastructure/in-memory-repositories.js';
import {
  CategoriesController,
  ProductsController,
} from './presentation/products.controller.js';

@Module({
  controllers: [ProductsController, CategoriesController],
  providers: [
    // Singletons: in-memory data must survive between requests.
    { provide: ProductRepository, useClass: InMemoryProductRepository },
    { provide: CategoryRepository, useClass: InMemoryCategoryRepository },
    { provide: Clock, useClass: SystemClock },
    {
      provide: ProductCatalogService,
      useFactory: (
        products: ProductRepository,
        categories: CategoryRepository,
        clock: Clock,
      ) => new ProductCatalogService(products, categories, clock),
      inject: [ProductRepository, CategoryRepository, Clock],
    },
  ],
})
export class CatalogModule {}
