from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('anomalies', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='anomaly',
            name='reason',
            field=models.TextField(blank=True, default=''),
        ),
    ]
