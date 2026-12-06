"""Template tag untuk ikon dan lencana status.

Pemakaian di template:
    {% load ui %}
    {% icon "clock" "h-5 w-5" %}
    {% status_badge transaksi.status %}
    {% late_flag %}
"""
from django import template
from django.utils.safestring import mark_safe

from core import ui_data

register = template.Library()


@register.simple_tag
def icon(name, css="h-5 w-5"):
    return mark_safe(ui_data.render_icon(name, css))


@register.simple_tag
def icon_filled(name, css="h-5 w-5"):
    return mark_safe(ui_data.render_icon_filled(name, css))


@register.simple_tag
def status_badge(status):
    return mark_safe(ui_data.render_status_badge(status))


@register.simple_tag
def late_flag():
    return mark_safe(ui_data.render_late_flag())
