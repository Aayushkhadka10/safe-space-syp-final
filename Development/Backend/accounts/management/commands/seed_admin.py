from django.core.management.base import BaseCommand
from accounts.models import User


class Command(BaseCommand):
    help = 'Create the default admin account'

    def handle(self, *args, **options):
        email = 'ssadmin@gmail.com'
        username = 'ssadmin'
        password = 'Admin@123'

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f'Admin "{email}" already exists — skipping.'))
            return

        User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            first_name='SafeSpace',
            last_name='Admin',
            role='admin',
            is_counselor=False,
        )
        self.stdout.write(self.style.SUCCESS(f'Admin account created: {email} / {password}'))
