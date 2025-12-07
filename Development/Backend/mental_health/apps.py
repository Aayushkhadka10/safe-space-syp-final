from django.apps import AppConfig

class MentalHealthConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'mental_health'
    
    def ready(self):
        # Import signals or any startup code here
        pass