import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../state/app_state.dart';

class SignupScreen extends ConsumerStatefulWidget {
  const SignupScreen({super.key});
  @override
  ConsumerState<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends ConsumerState<SignupScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController(),
      _email = TextEditingController(),
      _phone = TextEditingController(),
      _password = TextEditingController();
  static const _googleClient = String.fromEnvironment(
    'GOOGLE_SERVER_CLIENT_ID',
  );
  GoogleSignInAccount? _googleAccount;
  bool _busy = false, _sent = false;
  String? _error;
  @override
  void dispose() {
    for (final controller in [_name, _email, _phone, _password]) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _google() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final account = await GoogleSignIn(
        serverClientId: _googleClient,
        scopes: ['email'],
      ).signIn();
      if (account != null && mounted) {
        setState(() {
          _googleAccount = account;
          _email.text = account.email;
          _name.text = account.displayName ?? '';
        });
      }
    } catch (_) {
      if (mounted) {
        setState(
          () =>
              _error = 'Google is unavailable. You can still apply with email.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final token = _googleAccount == null
          ? null
          : (await _googleAccount!.authentication).idToken;
      if (_googleAccount != null && token == null) {
        throw StateError('Google token unavailable');
      }
      await ref
          .read(rtmControllerProvider.notifier)
          .api
          .dio
          .post(
            '/api/mobile/register',
            data: {
              'name': _name.text.trim(),
              'email': _email.text.trim(),
              'phone': _phone.text.trim(),
              'password': _password.text,
              'googleIdToken': ?token,
            },
          );
      if (mounted) setState(() => _sent = true);
    } on DioException catch (e) {
      if (mounted) {
        setState(
          () => _error = e.response?.data is Map
              ? e.response!.data['error']?.toString()
              : 'Could not submit. Check your connection.',
        );
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => _error = 'Could not verify your account. Please try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Join the field team')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            if (_sent) ...[
              const Icon(Icons.task_alt, size: 64),
              const SizedBox(height: 24),
              Text(
                'Application received',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 12),
              const Text(
                'Your account needs CRM administrator approval. Once approved, sign in with your email and the password you chose.',
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Back to sign in'),
              ),
            ] else
              Form(
                key: _form,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Start with your details.',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'Applications are reviewed by MEMA before staff access is granted.',
                    ),
                    const SizedBox(height: 24),
                    if (_googleClient.isNotEmpty) ...[
                      OutlinedButton(
                        onPressed: _busy ? null : _google,
                        child: Text(
                          _googleAccount == null
                              ? 'Continue with Google'
                              : 'Google account selected',
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],
                    TextFormField(
                      controller: _name,
                      decoration: const InputDecoration(labelText: 'Full name'),
                      validator: (v) => (v ?? '').trim().length < 2
                          ? 'Enter your full name'
                          : null,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _email,
                      readOnly: _googleAccount != null,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Email'),
                      validator: (v) =>
                          !RegExp(
                            r'^[^@\s]+@[^@\s]+\.[^@\s]+$',
                          ).hasMatch(v?.trim() ?? '')
                          ? 'Enter a valid email'
                          : null,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _phone,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        labelText: 'Phone number',
                      ),
                      validator: (v) => (v ?? '').trim().length < 7
                          ? 'Enter your phone number'
                          : null,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _password,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Choose a password',
                        helperText: 'At least 12 characters',
                      ),
                      validator: (v) => (v ?? '').length < 12
                          ? 'Use at least 12 characters'
                          : null,
                    ),
                    if (_error != null)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        child: Text(
                          _error!,
                          style: TextStyle(
                            color: Theme.of(context).colorScheme.error,
                          ),
                        ),
                      ),
                    const SizedBox(height: 24),
                    FilledButton(
                      onPressed: _busy ? null : _submit,
                      child: Text(_busy ? 'Submitting…' : 'Submit application'),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
