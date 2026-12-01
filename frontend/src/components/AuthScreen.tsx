import React, { useState, useEffect } from 'react';
import { YStack, XStack, Text, Button, Input, Spinner } from 'tamagui';
import { api } from '../lib/api';
import { AuthResponse } from '../types';

type AuthMode = 'select' | 'signin' | 'signup';

interface AuthScreenProps {
  onAuthSuccess: (authResponse: AuthResponse) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  useEffect(() => {
    console.log('AuthScreen mounted, mode:', mode);
  }, [mode]);

  // Sign in state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Sign up state
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpRole, setSignUpRole] = useState<'CLIENT' | 'TRAINER'>('CLIENT');

  const handleSignIn = async () => {
    if (!signInEmail || !signInPassword) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.login(signInEmail, signInPassword);
      onAuthSuccess(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!signUpName || !signUpEmail || !signUpPassword) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.register({
        name: signUpName,
        email: signUpEmail,
        password: signUpPassword,
        role: signUpRole,
      });
      onAuthSuccess(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign up. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'select') {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" backgroundColor="$background" padding="$4" gap="$4">
        <Text fontSize="$10" fontWeight="bold" color="black" marginBottom="$4">
          UTrain
        </Text>
        <Text fontSize="$6" color="black" marginBottom="$6" textAlign="center">
          Welcome to UTrain, sign in or create an account to get started.
        </Text>
        
        <YStack gap="$3" width="100%" maxWidth={400}>
          <Button
            size="$5"
            backgroundColor="white"
            borderRadius="$4"
            onPress={() => setMode('signin')}
            onHoverIn={() => setHoveredButton('signin')}
            onHoverOut={() => setHoveredButton(null)}
            onPressIn={() => setHoveredButton('signin')}
            onPressOut={() => setHoveredButton(null)}
            disabled={loading}
            borderWidth={4}
            borderColor={hoveredButton === 'signin' ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
          >
            <Text fontSize="$5" fontWeight="600" color="black">
              Sign In
            </Text>
          </Button>
          
          <Button
            size="$5"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            onPress={() => setMode('signup')}
            onHoverIn={() => setHoveredButton('signup')}
            onHoverOut={() => setHoveredButton(null)}
            onPressIn={() => setHoveredButton('signup')}
            onPressOut={() => setHoveredButton(null)}
            disabled={loading}
            borderWidth={4}
            borderColor={hoveredButton === 'signup' ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
          >
            <Text fontSize="$5" fontWeight="600" color="black">
              Sign Up
            </Text>
          </Button>
        </YStack>
      </YStack>
    );
  }

  if (mode === 'signin') {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" backgroundColor="$background" padding="$4" gap="$4">
        <Text fontSize="$8" fontWeight="bold" color="black" marginBottom="$2">
          Sign In
        </Text>
        
        {error && (
          <YStack backgroundColor="$red3" padding="$3" borderRadius="$4" width="100%" maxWidth={400}>
            <Text color="black" fontSize="$4">{error}</Text>
          </YStack>
        )}

        <YStack gap="$4" width="100%" maxWidth={400}>
          <YStack gap="$2">
            <Text fontSize="$4" color="black">Email</Text>
            <Input
              size="$4"
              placeholder="Enter your email"
              value={signInEmail}
              onChangeText={setSignInEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              disabled={loading}
            />
          </YStack>

          <YStack gap="$2">
            <Text fontSize="$4" color="black">Password</Text>
            <Input
              size="$4"
              placeholder="Enter your password"
              value={signInPassword}
              onChangeText={setSignInPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              disabled={loading}
            />
          </YStack>

          <XStack gap="$3" marginTop="$2">
            <Button
              flex={1}
              size="$4"
              backgroundColor="white"
              borderRadius="$4"
              onPress={handleSignIn}
              onHoverIn={() => setHoveredButton('signin-submit')}
              onHoverOut={() => setHoveredButton(null)}
              onPressIn={() => setHoveredButton('signin-submit')}
              onPressOut={() => setHoveredButton(null)}
              disabled={loading}
              borderWidth={4}
              borderColor={hoveredButton === 'signin-submit' ? "#FF2F00" : "transparent"}
              pressStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
              hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
            >
              {loading ? (
                <Spinner size="small" color="black" />
              ) : (
                <Text fontSize="$4" fontWeight="600" color="black">
                  Sign In
                </Text>
              )}
            </Button>
            
            <Button
              size="$4"
              backgroundColor="white"
              borderRadius="$4"
              onPress={() => {
                setMode('select');
                setError(null);
                setSignInEmail('');
                setSignInPassword('');
              }}
              onHoverIn={() => setHoveredButton('signin-back')}
              onHoverOut={() => setHoveredButton(null)}
              onPressIn={() => setHoveredButton('signin-back')}
              onPressOut={() => setHoveredButton(null)}
              disabled={loading}
              borderWidth={4}
              borderColor={hoveredButton === 'signin-back' ? "#FF2F00" : "transparent"}
              pressStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
              hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
            >
              <Text fontSize="$4" color="black">Back</Text>
            </Button>
          </XStack>
        </YStack>
      </YStack>
    );
  }

  // Sign up mode
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" backgroundColor="$background" padding="$4" gap="$4">
      <Text fontSize="$8" fontWeight="bold" color="black" marginBottom="$2">
        Sign Up
      </Text>
      
      {error && (
        <YStack backgroundColor="$red3" padding="$3" borderRadius="$4" width="100%" maxWidth={400}>
          <Text color="black" fontSize="$4">{error}</Text>
        </YStack>
      )}

      <YStack gap="$4" width="100%" maxWidth={400}>
        <YStack gap="$2">
          <Text fontSize="$4" color="black">Name</Text>
          <Input
            size="$4"
            placeholder="Enter your full name"
            value={signUpName}
            onChangeText={setSignUpName}
            autoCapitalize="words"
            disabled={loading}
          />
        </YStack>

        <YStack gap="$2">
          <Text fontSize="$4" color="black">Email</Text>
          <Input
            size="$4"
            placeholder="Enter your email"
            value={signUpEmail}
            onChangeText={setSignUpEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            disabled={loading}
          />
        </YStack>

        <YStack gap="$2">
          <Text fontSize="$4" color="black">Password</Text>
          <Input
            size="$4"
            placeholder="Enter your password"
            value={signUpPassword}
            onChangeText={setSignUpPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
            disabled={loading}
          />
        </YStack>

        <YStack gap="$2">
          <Text fontSize="$4" color="black">Role</Text>
          <XStack gap="$2" width="100%">
            <Button
              flex={1}
              size="$4"
              backgroundColor={signUpRole === 'CLIENT' ? '#FF6E6E' : 'white'}
              borderRadius="$4"
              onPress={() => setSignUpRole('CLIENT')}
              onHoverIn={() => setHoveredButton('role-client')}
              onHoverOut={() => setHoveredButton(null)}
              onPressIn={() => setHoveredButton('role-client')}
              onPressOut={() => setHoveredButton(null)}
              disabled={loading}
              borderWidth={4}
              borderColor={hoveredButton === 'role-client' ? "#FF2F00" : "transparent"}
              pressStyle={{ 
                borderColor: "#FF2F00", 
                backgroundColor: signUpRole === 'CLIENT' ? '#FF6E6E' : 'white' 
              }}
              hoverStyle={{ 
                borderColor: "#FF2F00", 
                backgroundColor: signUpRole === 'CLIENT' ? '#FF6E6E' : 'white' 
              }}
            >
              <Text fontSize="$4" fontWeight="600" color="black">
                Client
              </Text>
            </Button>
            <Button
              flex={1}
              size="$4"
              backgroundColor={signUpRole === 'TRAINER' ? '#FF6E6E' : 'white'}
              borderRadius="$4"
              onPress={() => setSignUpRole('TRAINER')}
              onHoverIn={() => setHoveredButton('role-trainer')}
              onHoverOut={() => setHoveredButton(null)}
              onPressIn={() => setHoveredButton('role-trainer')}
              onPressOut={() => setHoveredButton(null)}
              disabled={loading}
              borderWidth={4}
              borderColor={hoveredButton === 'role-trainer' ? "#FF2F00" : "transparent"}
              pressStyle={{ 
                borderColor: "#FF2F00", 
                backgroundColor: signUpRole === 'TRAINER' ? '#FF6E6E' : 'white' 
              }}
              hoverStyle={{ 
                borderColor: "#FF2F00", 
                backgroundColor: signUpRole === 'TRAINER' ? '#FF6E6E' : 'white' 
              }}
            >
              <Text fontSize="$4" fontWeight="600" color="black">
                Trainer
              </Text>
            </Button>
          </XStack>
        </YStack>

        <XStack gap="$3" marginTop="$2">
          <Button
            flex={1}
            size="$4"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            onPress={handleSignUp}
            onHoverIn={() => setHoveredButton('signup-submit')}
            onHoverOut={() => setHoveredButton(null)}
            onPressIn={() => setHoveredButton('signup-submit')}
            onPressOut={() => setHoveredButton(null)}
            disabled={loading}
            borderWidth={4}
            borderColor={hoveredButton === 'signup-submit' ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
          >
            {loading ? (
              <Spinner size="small" color="black" />
            ) : (
              <Text fontSize="$4" fontWeight="600" color="black">
                Sign Up
              </Text>
            )}
          </Button>
          
          <Button
            size="$4"
            backgroundColor="white"
            borderRadius="$4"
            onPress={() => {
              setMode('select');
              setError(null);
              setSignUpName('');
              setSignUpEmail('');
              setSignUpPassword('');
              setSignUpRole('CLIENT');
            }}
            onHoverIn={() => setHoveredButton('signup-back')}
            onHoverOut={() => setHoveredButton(null)}
            onPressIn={() => setHoveredButton('signup-back')}
            onPressOut={() => setHoveredButton(null)}
            disabled={loading}
            borderWidth={4}
            borderColor={hoveredButton === 'signup-back' ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "white" }}
          >
            <Text fontSize="$4" color="black">Back</Text>
          </Button>
        </XStack>
      </YStack>
    </YStack>
  );
}

