import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axiosInstance from '../../lib/axios'
import toast from 'react-hot-toast'
import CommonForms from './ComonForms' 
import { loginFormController } from '../../Data/Data'
import { useDispatch } from 'react-redux'
import { authAction } from '../../redux/store'
import ShopName from '@/component/ShopName'
import { withCsrf } from '../../lib/csrf'

const initialState = { email: '', password: '' }

const Login = () => {
  const [formData, setFormData] = useState(initialState)
  const [isLoading, setIsLoading] = useState(false)
  const [failedLoginAttempts, setFailedLoginAttempts] = useState(0)
  // Set while an admin still has to enter the code from their email.
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const finishLogin = ({ user, accountType }) => {
    setFailedLoginAttempts(0);

    // Persist display data in Redux (JWT remains stored in HttpOnly cookie)
    dispatch(authAction.login({ user, role: user?.role, accountType }));
    toast.success('Login successful!');

    const role = user?.role?.toUpperCase();
    if (role === 'ADMIN') {
      navigate('/admin');
    } else if (accountType === 'DEALER' || role === 'DEALER') {
      navigate('/dealer');
    } else {
      navigate('/');
    }
  }

  const leaveCodeStep = () => {
    setChallenge('')
    setCode('')
  }

  const handleCodeSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const config = await withCsrf({ withCredentials: true });
      const { data } = await axiosInstance.post('/verify-admin-login', { challenge, code }, config);
      finishLogin(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not check the code. Please try again.');
      setCode('');
      if (error.response?.data?.restartLogin) leaveCodeStep();
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    const errorToastStyle = {
      style: {
        border: '2px solid #ef4444',
        padding: '12px 16px',
        color: '#1f2937',
        fontWeight: '500',
        backgroundColor: '#fff',
      },
      duration: 3000,
    };

    try {
      // 1. Fetch baseline CSRF configuration with credentials enabled
      const baseConfig = await withCsrf({ withCredentials: true });
      const response = await axiosInstance.post('/user-login', formData, baseConfig);
      if (response.data.requiresCode) {
        setChallenge(response.data.challenge);
        setFormData((current) => ({ ...current, password: '' }));
        toast.success(response.data.message);
      } else {
        finishLogin(response.data);
      }
    } catch (error) {
      // Extract backend response error message
      const serverMessage = error.response?.data?.message || 'Login failed. Please try again.';
      let failedCount = failedLoginAttempts;
      if (error.response?.status === 401) {
        failedCount += 1;
        setFailedLoginAttempts((attempts) => attempts + 1);
      }

      // Unverified accounts must complete OTP verification before they can log in.
      if (error.response?.status === 403 && error.response?.data?.isVerified === false) {
        toast.error(serverMessage, errorToastStyle);
        navigate('/auth/otp-verify', {
          state: {
            email: formData.email.trim().toLowerCase(),
            otpExpiresAt: error.response.data.otpExpiresAt,
          },
        });
      } else if (error.response?.status === 403) {
        toast.error(serverMessage, errorToastStyle);
      } else if (error.response?.status === 401) {
        const attemptsRemaining = error.response?.data?.remainingAttempts ?? Math.max(0, 7 - failedCount);
        const attemptsLabel = attemptsRemaining === 1 ? 'attempt' : 'attempts';
        toast.error(`${serverMessage} ${attemptsRemaining} ${attemptsLabel} remaining.`, errorToastStyle);
      } else {
        toast.error(serverMessage, errorToastStyle);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-transparent flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-md min-h-0 flex flex-col justify-center space-y-4 overflow-y-auto bg-white/10 border border-slate-200/20 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-lg backdrop-blur-sm">
        <div className="text-center shrink-0">
          <ShopName />
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight leading-tight">
            Sign in to your
          </h2>
          <p className="text-[11px] text-gray-400 mt-0.5">
            <span className="font-semibold text-indigo-600">Asapong</span> account
          </p>
        </div>

        <div className="min-h-0 py-1">
          {challenge ? (
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <label htmlFor="admin-code" className="block text-sm font-medium text-gray-700">
                Enter the 6-digit code we sent to {formData.email.trim()}
              </label>
              <input
                id="admin-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-center text-xl font-semibold tracking-[0.4em] text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={isLoading || code.length !== 6}
                className="w-full rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-400"
              >
                {isLoading ? 'Checking...' : 'Finish signing in'}
              </button>
              <button type="button" onClick={leaveCodeStep} className="w-full text-xs font-semibold text-indigo-600 hover:text-indigo-500">
                No code? Sign in again to get a new one
              </button>
            </form>
          ) : (
          <CommonForms
            formControl={loginFormController}
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleSubmit}
            buttonText={isLoading ? 'Signing in...' : 'Sign In'}
            failedLoginAttempts={failedLoginAttempts}
          />
          )}
        </div>

        <div className="pt-2 border-t border-gray-100 text-center shrink-0 space-y-1.5">
          <p className="text-xs text-gray-400">
            Don't have an account?{' '}
            <Link to="/auth/register" className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors duration-200 underline underline-offset-4 decoration-indigo-200 hover:decoration-indigo-500">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
