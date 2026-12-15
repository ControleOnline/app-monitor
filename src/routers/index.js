import React, {useMemo} from 'react'
import {createNativeStackNavigator} from '@react-navigation/native-stack'
import {getStateFromPath as defaultGetStateFromPath, getPathFromState as defaultGetPathFromState} from '@react-navigation/native'
import {MaterialCommunityIcons} from '@expo/vector-icons'
import {Pressable, StyleSheet} from 'react-native'

import DefaultLayout from '@controleonline/ui-layout/src/react/layouts/DefaultLayout'
import commonRoutes from '@controleonline/ui-common/src/react/router/routes'
import loginRoutes from '@controleonline/ui-login/src/react/router/routes'
import peopleRoutes from '@controleonline/ui-people/src/react/router/routes'
import monitorRoutes, {MonitorCompaniesPage} from '../monitor/routes'
import {publicNavigationPath, stripBasePath, withBasePath} from './browserPath'
import {createStableRouteComponents} from './stableRouteComponents'

// C3PO (app type MONITOR) routes only: the community business modules
// (orders, products, shop, logistic, ...) are not part of the monitor.
const Stack = createNativeStackNavigator()

const routerStyles = StyleSheet.create({
  headerBackButton: {alignItems: 'center', height: 40, justifyContent: 'center', marginLeft: -8, width: 40},
})

const DEFAULT_ROUTE_OPTIONS = {headerShown: true, headerBackVisible: true, showBottomToolBar: true}

const resolveRouteOptions = (screenOptions, args = {}) => {
  const resolvedOptions = typeof screenOptions === 'function' ? screenOptions(args) : (screenOptions || {})
  const {headerBackFallback, ...nativeOptions} = resolvedOptions

  if (typeof nativeOptions.title === 'function') {
    nativeOptions.title = nativeOptions.title(args)
  }

  if (headerBackFallback && nativeOptions.headerShown !== false) {
    nativeOptions.headerBackVisible = false
    nativeOptions.headerLeft = () => (
      <Pressable
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        hitSlop={8}
        style={routerStyles.headerBackButton}
        onPress={() => {
          const {navigation, route} = args
          if (navigation?.canGoBack?.()) {
            navigation.goBack()
            return
          }
          const fallback = typeof headerBackFallback === 'function' ? headerBackFallback({navigation, route}) : headerBackFallback
          if (Array.isArray(fallback?.resetRoutes) && fallback.resetRoutes.length > 0) {
            navigation?.reset?.({index: fallback.resetRoutes.length - 1, routes: fallback.resetRoutes})
            return
          }
          if (fallback?.name) navigation?.navigate?.(fallback.name, fallback.params || {})
        }}>
        <MaterialCommunityIcons color="#0F172A" name="arrow-left" size={24} />
      </Pressable>
    )
  }

  return {...DEFAULT_ROUTE_OPTIONS, ...nativeOptions, headerBackFallback}
}

export const allRoutes = [
  ...commonRoutes,
  ...loginRoutes,
  ...peopleRoutes,
  ...monitorRoutes,
  {
    name: 'HomePage',
    component: MonitorCompaniesPage,
    options: {
      headerShown: false,
      headerBackVisible: true,
      title: 'C3PO',
      showBottomToolBar: true,
      showBottomCart: false,
      showCompanyFilter: true,
    },
  },
]

const routeDefinitions = (() => {
  const seen = new Set()
  return allRoutes.filter(route => {
    if (!route?.name || !route?.component) return false
    if (seen.has(route.name)) return false
    seen.add(route.name)
    return true
  })
})()

const WrappedComponent = (screenOptions, Component) => ({navigation, route}) => {
  const options = useMemo(() => resolveRouteOptions(screenOptions, {navigation, route}), [navigation, route])
  return (
    <DefaultLayout navigation={navigation} route={route} options={options}>
      <Component navigation={navigation} route={route} />
    </DefaultLayout>
  )
}

const stableRouteComponents = createStableRouteComponents(routeDefinitions, WrappedComponent)

export const linking = (() => {
  const screens = {}
  for (const route of routeDefinitions) {
    screens[route.name] =
      route.name === 'HomePage' ? '' : route.path || route.name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
  }

  return {
    prefixes: ['/', 'http://localhost:19006'],
    config: {screens},
    getPathFromState(state, options) {
      return withBasePath(publicNavigationPath(defaultGetPathFromState(state, options)))
    },
    getStateFromPath(path, options) {
      return defaultGetStateFromPath(stripBasePath(String(path || '')), options)
    },
  }
})()

export default function Routes() {
  return (
    <Stack.Navigator detachInactiveScreens initialRouteName="HomePage">
      {routeDefinitions.map(route => (
        <Stack.Screen
          component={stableRouteComponents.get(route)}
          initialParams={route.initialParams}
          key={route.name}
          name={route.name}
          options={args => resolveRouteOptions(route.options, args)}
        />
      ))}
    </Stack.Navigator>
  )
}
