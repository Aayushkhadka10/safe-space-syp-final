from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from mental_health.models import Resource, Therapist

User = get_user_model()

COUNSELORS = [
    {
        'username': 'dr.sarah',
        'email': 'sarah.johnson@safespace.com',
        'first_name': 'Sarah',
        'last_name': 'Johnson',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. Sarah Johnson',
            'specialization': 'anxiety',
            'bio': 'Licensed psychologist with 12 years of experience specializing in anxiety disorders and cognitive behavioral therapy.',
            'experience_years': 12,
            'phone': '+977-9801000001',
            'location': 'Kathmandu, Nepal',
            'consultation_fee': 1500.00,
            'is_available': True,
        },
    },
    {
        'username': 'dr.michael',
        'email': 'michael.chen@safespace.com',
        'first_name': 'Michael',
        'last_name': 'Chen',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. Michael Chen',
            'specialization': 'depression',
            'bio': 'Board-certified psychiatrist focused on depression treatment using evidence-based approaches including medication management and talk therapy.',
            'experience_years': 15,
            'phone': '+977-9801000002',
            'location': 'Lalitpur, Nepal',
            'consultation_fee': 2000.00,
            'is_available': True,
        },
    },
    {
        'username': 'dr.emily',
        'email': 'emily.williams@safespace.com',
        'first_name': 'Emily',
        'last_name': 'Williams',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. Emily Williams',
            'specialization': 'trauma',
            'bio': 'Trauma-informed therapist specializing in EMDR therapy and helping survivors of abuse, accidents, and other traumatic experiences.',
            'experience_years': 10,
            'phone': '+977-9801000003',
            'location': 'Bhaktapur, Nepal',
            'consultation_fee': 1800.00,
            'is_available': True,
        },
    },
    {
        'username': 'dr.james',
        'email': 'james.patel@safespace.com',
        'first_name': 'James',
        'last_name': 'Patel',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. James Patel',
            'specialization': 'relationship',
            'bio': 'Couples and family therapist with expertise in communication patterns, conflict resolution, and relationship rebuilding.',
            'experience_years': 8,
            'phone': '+977-9801000004',
            'location': 'Pokhara, Nepal',
            'consultation_fee': 1600.00,
            'is_available': True,
        },
    },
    {
        'username': 'dr.lisa',
        'email': 'lisa.rodriguez@safespace.com',
        'first_name': 'Lisa',
        'last_name': 'Rodriguez',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. Lisa Rodriguez',
            'specialization': 'general',
            'bio': 'Experienced general counselor offering a warm, non-judgmental space for personal growth, self-discovery, and emotional healing.',
            'experience_years': 14,
            'phone': '+977-9801000005',
            'location': 'Kathmandu, Nepal',
            'consultation_fee': 1200.00,
            'is_available': True,
        },
    },
    {
        'username': 'dr.david',
        'email': 'david.kim@safespace.com',
        'first_name': 'David',
        'last_name': 'Kim',
        'password': 'Counselor@123',
        'therapist': {
            'name': 'Dr. David Kim',
            'specialization': 'addiction',
            'bio': 'Addiction counselor specializing in substance use disorders, behavioral addictions, and relapse prevention strategies.',
            'experience_years': 11,
            'phone': '+977-9801000006',
            'location': 'Chitwan, Nepal',
            'consultation_fee': 1400.00,
            'is_available': False,
        },
    },
]

SAMPLE_USERS = [
    {'username': 'testuser1', 'email': 'testuser1@safespace.com', 'first_name': 'Aarav', 'last_name': 'Sharma', 'password': 'User@123'},
    {'username': 'testuser2', 'email': 'testuser2@safespace.com', 'first_name': 'Sita', 'last_name': 'Thapa', 'password': 'User@123'},
    {'username': 'testuser3', 'email': 'testuser3@safespace.com', 'first_name': 'Rohan', 'last_name': 'Gurung', 'password': 'User@123'},
]


class Command(BaseCommand):
    help = 'Seed sample resources, counselor users + therapist profiles, and test users'

    def handle(self, *args, **options):
        # ── Resources ──
        if Resource.objects.exists():
            self.stdout.write(self.style.WARNING('Resources already seeded — skipping.'))
        else:
            resources = [
                Resource(title='Understanding Anxiety', description='A comprehensive guide to understanding anxiety disorders, their causes, symptoms and effective coping strategies.', category='article', url='https://www.nimh.nih.gov/health/topics/anxiety-disorders', tags='anxiety,mental health,coping', is_free=True, rating=4.8),
                Resource(title='Meditation for Beginners', description='Learn the basics of meditation and how regular practice can improve your mental health and well-being.', category='video', url='https://www.youtube.com/watch?v=meditation', tags='meditation,mindfulness,wellness', is_free=True, rating=4.7),
                Resource(title='The Happiness Trap', description='An evidence-based guide using Acceptance and Commitment Therapy to overcome stress, anxiety and depression.', category='book', url='https://www.goodreads.com/book/show/3250347', tags='happiness,therapy,self-help', is_free=False, rating=4.6),
                Resource(title='Headspace: Guided Meditation', description='A popular app offering guided meditation sessions, sleep sounds, and mindfulness exercises.', category='app', url='https://www.headspace.com', tags='meditation,app,sleep,mindfulness', is_free=False, rating=4.5),
                Resource(title='Coping with Depression', description='Expert advice on recognizing signs of depression and practical steps you can take to feel better.', category='article', url='https://www.helpguide.org/articles/depression', tags='depression,mental health,recovery', is_free=True, rating=4.4),
                Resource(title='Mental Health Matters Podcast', description='Weekly conversations with therapists and real people sharing their mental health journeys.', category='podcast', url='https://open.spotify.com/show/mentalhealthmatters', tags='podcast,stories,therapy', is_free=True, rating=4.3),
                Resource(title='Sleep Hygiene Guide', description='Simple, science-backed tips for improving your sleep quality and establishing healthy bedtime routines.', category='article', url='https://www.sleepfoundation.org/sleep-hygiene', tags='sleep,wellness,habits', is_free=True, rating=4.7),
                Resource(title='Stress Management Techniques', description='Learn proven techniques to manage stress including deep breathing, progressive muscle relaxation and more.', category='video', url='https://www.youtube.com/watch?v=stressmanagement', tags='stress,relaxation,techniques', is_free=True, rating=4.5),
                Resource(title='BetterHelp Online Counseling', description='Access licensed therapists from the comfort of your home through text, phone, or video sessions.', category='website', url='https://www.betterhelp.com', tags='counseling,online,therapy', is_free=False, rating=4.2),
                Resource(title='Building Healthy Relationships', description='Understanding communication patterns, setting boundaries, and nurturing meaningful connections.', category='article', url='https://www.psychologytoday.com/relationships', tags='relationships,communication,boundaries', is_free=True, rating=4.6),
                Resource(title='Yoga for Mental Health', description='Discover how yoga practice can reduce anxiety, improve mood, and boost overall mental wellness.', category='video', url='https://www.youtube.com/watch?v=yogamentalhealth', tags='yoga,exercise,wellness,mindfulness', is_free=True, rating=4.8),
                Resource(title='Journaling for Healing', description='How the simple practice of journaling can help process emotions, reduce stress, and promote self-awareness.', category='article', url='https://www.psychcentral.com/journaling', tags='journaling,self-care,emotions', is_free=True, rating=4.4),
            ]
            Resource.objects.bulk_create(resources)
            self.stdout.write(self.style.SUCCESS(f'Created {len(resources)} resources.'))

        # ── Counselor Users + Therapist Profiles ──
        created_counselors = 0
        for c in COUNSELORS:
            user, user_created = User.objects.get_or_create(
                email=c['email'],
                defaults={
                    'username': c['username'],
                    'first_name': c['first_name'],
                    'last_name': c['last_name'],
                    'role': 'counselor',
                    'is_counselor': True,
                },
            )
            if user_created:
                user.set_password(c['password'])
                user.save()

            t_data = c['therapist']
            _, t_created = Therapist.objects.get_or_create(
                user=user,
                defaults={
                    'name': t_data['name'],
                    'specialization': t_data['specialization'],
                    'bio': t_data['bio'],
                    'experience_years': t_data['experience_years'],
                    'phone': t_data['phone'],
                    'email': c['email'],
                    'location': t_data['location'],
                    'consultation_fee': t_data['consultation_fee'],
                    'is_available': t_data['is_available'],
                },
            )
            if user_created or t_created:
                created_counselors += 1

        if created_counselors:
            self.stdout.write(self.style.SUCCESS(f'Created {created_counselors} counselor account(s) with therapist profiles.'))
        else:
            self.stdout.write(self.style.WARNING('Counselor accounts already seeded — skipping.'))

        # ── Sample Regular Users ──
        created_users = 0
        for u in SAMPLE_USERS:
            user, created = User.objects.get_or_create(
                email=u['email'],
                defaults={
                    'username': u['username'],
                    'first_name': u['first_name'],
                    'last_name': u['last_name'],
                    'role': 'user',
                },
            )
            if created:
                user.set_password(u['password'])
                user.save()
                created_users += 1

        if created_users:
            self.stdout.write(self.style.SUCCESS(f'Created {created_users} sample user account(s).'))
        else:
            self.stdout.write(self.style.WARNING('Sample users already seeded — skipping.'))

        self.stdout.write(self.style.SUCCESS('\nSeed complete! Login credentials:'))
        self.stdout.write('  Counselors: dr.sarah / dr.michael / dr.emily / dr.james / dr.lisa / dr.david')
        self.stdout.write('    Email: <first>.<last>@safespace.com  |  Password: Counselor@123')
        self.stdout.write('  Users: testuser1 / testuser2 / testuser3')
        self.stdout.write('    Email: testuser<N>@safespace.com  |  Password: User@123')
