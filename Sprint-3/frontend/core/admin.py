"""Django Admin bawaan (di /django-admin/) untuk pengelolaan data cadangan."""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from core import models


@admin.register(models.User)
class BorrowMateUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("BorrowMate", {"fields": ("full_name", "nim", "phone_number", "role")}),)
    list_display = ("username", "full_name", "nim", "email", "is_active", "is_staff")
    search_fields = ("username", "full_name", "nim", "email")


class ItemImageInline(admin.TabularInline):
    model = models.ItemImage
    extra = 0


@admin.register(models.Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "category", "is_available", "is_active")
    list_filter = ("category", "is_available", "is_active")
    search_fields = ("title", "description")
    inlines = [ItemImageInline]


@admin.register(models.Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class EventInline(admin.TabularInline):
    model = models.TransactionEvent
    extra = 0


@admin.register(models.Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ("item", "borrower", "start_date", "end_date", "status")
    list_filter = ("status",)
    inlines = [EventInline]


admin.site.register(models.Review)
admin.site.register(models.Notification)
