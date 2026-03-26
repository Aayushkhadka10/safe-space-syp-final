from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('mental_health', '0009_remove_callrecord_recording'),
    ]

    operations = [
        migrations.AddField(
            model_name='session',
            name='meet_link',
            field=models.URLField(blank=True, default='', max_length=500),
        ),
    ]
