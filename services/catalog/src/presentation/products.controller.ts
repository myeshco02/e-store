import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ProductCatalogService } from '../application/product-catalog.service.js';
import { ProductId, SYSTEM_USER_ID } from '../domain/ids.js';
import { ProductRequest } from './dto/product-request.dto.js';
import {
  CategoryResponse,
  ProductResponse,
  toCategoryResponse,
  toProductResponse,
} from './dto/responses.dto.js';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly catalog: ProductCatalogService) {}

  @Get()
  async list(): Promise<ProductResponse[]> {
    return (await this.catalog.list()).map(toProductResponse);
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number): Promise<ProductResponse> {
    return toProductResponse(await this.catalog.get(ProductId(id)));
  }

  @Post()
  async create(@Body() body: ProductRequest): Promise<ProductResponse> {
    return toProductResponse(await this.catalog.create(body, SYSTEM_USER_ID));
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ProductRequest,
  ): Promise<ProductResponse> {
    return toProductResponse(
      await this.catalog.update(ProductId(id), body, SYSTEM_USER_ID),
    );
  }

  /** Soft delete: the product is flagged as deleted and no longer returned. */
  @Delete(':id')
  @HttpCode(204)
  async delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalog.delete(ProductId(id), SYSTEM_USER_ID);
  }
}

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly catalog: ProductCatalogService) {}

  @Get()
  async list(): Promise<CategoryResponse[]> {
    return (await this.catalog.listCategories()).map(toCategoryResponse);
  }
}
