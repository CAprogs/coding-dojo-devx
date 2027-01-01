{# Third-party HTML to plain text: scripts and tags removed, paragraphs kept as line breaks. #}
{% macro html_to_text(column) -%}
    {%- set breaks = "regexp_replace(" ~ column ~ ", '(?is)<script[^>]*>.*?</script>|<style[^>]*>.*?</style>', '', 'g')" -%}
    {%- set lines = "regexp_replace(" ~ breaks ~ ", '(?i)<br\\s*/?>|</(p|div|li|h[1-6])>', chr(10), 'g')" -%}
    {%- set text = "regexp_replace(" ~ lines ~ ", '<[^>]*>', '', 'g')" -%}
    {#- '&amp;' comes last so that '&amp;lt;' is not decoded twice -#}
    {%- set ns = namespace(text=text) -%}
    {%- for entity, char in [('&nbsp;', "' '"), ('&quot;', "'\"'"), ('&#39;', "''''"), ('&rsquo;', "'’'"), ('&lt;', "'<'"), ('&gt;', "'>'"), ('&amp;', "'&'")] -%}
        {%- set ns.text = "replace(" ~ ns.text ~ ", '" ~ entity ~ "', " ~ char ~ ")" -%}
    {%- endfor %}
    nullif(trim(regexp_replace({{ ns.text }}, '[ \t]*\n\s*', chr(10), 'g'), ' ' || chr(10)), '')
{%- endmacro %}
