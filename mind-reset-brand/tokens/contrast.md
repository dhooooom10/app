# جدول التباين (WCAG 2.2)

النص يحتاج 4.5:1، والأشكال والنص الكبير 3:1. يولّده `tools-mindreset/brand_tokens.py` من ألوان التطبيق نفسها. الجدول الكامل لكل أزواج الواجهة في التطبيق: `docs/design/CONTRAST.md`.

## الوضع الداكن (الأساسي)

| الزوج | الأمامي | الخلفية | النسبة | المطلوب | النتيجة |
|---|---|---|---|---|---|
| text on bg | `#F5F2E9` | `#0E1624` | 16.19 | 4.5 | AA |
| text on surface | `#F5F2E9` | `#182030` | 14.56 | 4.5 | AA |
| textMuted on bg | `#BCB7A9` | `#0E1624` | 9.05 | 4.5 | AA |
| textMuted on surface | `#BCB7A9` | `#182030` | 8.14 | 4.5 | AA |
| primary on bg | `#37D8C9` | `#0E1624` | 10.21 | 4.5 | AA |
| primary on surface | `#37D8C9` | `#182030` | 9.18 | 4.5 | AA |
| onPrimary on primary | `#0E1624` | `#37D8C9` | 10.21 | 4.5 | AA |
| accent on surface | `#FCBE54` | `#182030` | 9.81 | 4.5 | AA |
| success on surface | `#6FDEA7` | `#182030` | 9.85 | 4.5 | AA |
| danger on surface | `#ED8C84` | `#182030` | 6.74 | 4.5 | AA |
| miss on surface | `#DEA9C1` | `#182030` | 8.19 | 4.5 | AA |
| wellness on wellnessBg | `#91D4E0` | `#081A21` | 10.76 | 4.5 | AA |
| text on wellnessBg | `#F5F2E9` | `#081A21` | 15.90 | 4.5 | AA |
| onWellness on wellness | `#0E1624` | `#91D4E0` | 10.96 | 4.5 | AA |
| focus: text on surface | `#B4E373` | `#182030` | 11.01 | 4.5 | AA |
| focus: onSkillBlock on block | `#0E1624` | `#B4E373` | 12.23 | 4.5 | AA |
| memory: text on surface | `#BF9BFE` | `#182030` | 7.25 | 4.5 | AA |
| memory: onSkillBlock on block | `#0E1624` | `#B688FE` | 6.85 | 4.5 | AA |
| logic: text on surface | `#71BFFF` | `#182030` | 8.23 | 4.5 | AA |
| logic: onSkillBlock on block | `#0E1624` | `#6BB9F8` | 8.56 | 4.5 | AA |
| speed: text on surface | `#FD9A73` | `#182030` | 7.80 | 4.5 | AA |
| speed: onSkillBlock on block | `#0E1624` | `#F99770` | 8.36 | 4.5 | AA |
| deep: text on surface | `#E7DDC8` | `#182030` | 12.09 | 4.5 | AA |
| deep: onSkillBlock on block | `#0E1624` | `#E7DDC8` | 13.44 | 4.5 | AA |
| mark stroke deep on icon field | `#E7DDC8` | `#182030` | 12.09 | 3 | AA |
| mark stroke focus on icon field | `#37D8C9` | `#182030` | 9.18 | 3 | AA |
| mark stroke speed on icon field | `#FD9A73` | `#182030` | 7.80 | 3 | AA |
| mark stroke memory on icon field | `#BF9BFE` | `#182030` | 7.25 | 3 | AA |

## الوضع الفاتح

| الزوج | الأمامي | الخلفية | النسبة | المطلوب | النتيجة |
|---|---|---|---|---|---|
| text on bg | `#161F30` | `#F9F7F1` | 15.40 | 4.5 | AA |
| text on surface | `#161F30` | `#FEFDFB` | 16.23 | 4.5 | AA |
| textMuted on bg | `#505866` | `#F9F7F1` | 6.69 | 4.5 | AA |
| textMuted on surface | `#505866` | `#FEFDFB` | 7.05 | 4.5 | AA |
| primary on bg | `#02736E` | `#F9F7F1` | 5.33 | 4.5 | AA |
| primary on surface | `#02736E` | `#FEFDFB` | 5.61 | 4.5 | AA |
| onPrimary on primary | `#FDFCF9` | `#02736E` | 5.56 | 4.5 | AA |
| accent on surface | `#995B03` | `#FEFDFB` | 5.36 | 4.5 | AA |
| success on surface | `#0B764D` | `#FEFDFB` | 5.56 | 4.5 | AA |
| danger on surface | `#B63B39` | `#FEFDFB` | 5.62 | 4.5 | AA |
| miss on surface | `#8F5270` | `#FEFDFB` | 5.72 | 4.5 | AA |
| wellness on wellnessBg | `#246876` | `#EBF6F8` | 5.75 | 4.5 | AA |
| text on wellnessBg | `#161F30` | `#EBF6F8` | 14.98 | 4.5 | AA |
| onWellness on wellness | `#FDFCF9` | `#246876` | 6.17 | 4.5 | AA |
| focus: text on surface | `#4D7002` | `#FEFDFB` | 5.68 | 4.5 | AA |
| focus: onSkillBlock on block | `#0E1624` | `#B4E373` | 12.23 | 4.5 | AA |
| memory: text on surface | `#7444B4` | `#FEFDFB` | 6.40 | 4.5 | AA |
| memory: onSkillBlock on block | `#0E1624` | `#B688FE` | 6.85 | 4.5 | AA |
| logic: text on surface | `#1666AA` | `#FEFDFB` | 5.88 | 4.5 | AA |
| logic: onSkillBlock on block | `#0E1624` | `#6BB9F8` | 8.56 | 4.5 | AA |
| speed: text on surface | `#A4512E` | `#FEFDFB` | 5.44 | 4.5 | AA |
| speed: onSkillBlock on block | `#0E1624` | `#F99770` | 8.36 | 4.5 | AA |
| deep: text on surface | `#6A5742` | `#FEFDFB` | 6.76 | 4.5 | AA |
| deep: onSkillBlock on block | `#0E1624` | `#E2D6BE` | 12.59 | 4.5 | AA |
| mark stroke deep on paper | `#6A5742` | `#F9F7F1` | 6.42 | 3 | AA |
| mark stroke focus on paper | `#02736E` | `#F9F7F1` | 5.33 | 3 | AA |
| mark stroke speed on paper | `#A4512E` | `#F9F7F1` | 5.17 | 3 | AA |
| mark stroke memory on paper | `#7444B4` | `#F9F7F1` | 6.07 | 3 | AA |
