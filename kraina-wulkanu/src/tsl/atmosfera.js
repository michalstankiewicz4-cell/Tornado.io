/* TSL: przeniesione z wersji WebGL 2 */
import { float, div, add, vec3, mul, struct, Fn, exp, max, sub, abs, dot, If, vec2, sqrt, clamp, smoothstep, mix, bool, select, Loop, length, vec4, cos, sin, normalize, min } from 'three/tsl';
import { uT_s, uM_s, uKs, uKc, uI_s, uSun, uEc, uMo, uOv, uOd, uZo, uCz } from '../dane.js';
import { H } from './kafelki.js';
import { hz } from './pogoda.js';


export const PI = float( 3.14159265 );
export const RE = float( 6371. );
export const HA = float( div( 100., RE ) );
export const RT = float( add( 1., HA ) );
export const BR = vec3( vec3( 5.802, 13.558, 33.1 ).mul( 1e-3 ).mul( RE ) );
export const OZ = vec3( vec3( .650, 1.881, .085 ).mul( 1e-3 ).mul( RE ) );
export const BMS = float( mul( 3.996e-3, RE ).mul( 1.5 ) );
export const BME = float( mul( 4.440e-3, RE ).mul( 1.5 ) );

export const Med = struct( {
	sr: 'vec3',
	sm: 'float',
	ex: 'vec3'
}, 'Med' );

export const med = /*@__PURE__*/ Fn( ( [ h ] ) => {

	const o_ = Med().toVar();
	const sr = vec3( 0 ).toVar();
	const sm = float( 0 ).toVar();
	const ex = vec3( 0 ).toVar();
	const k = float( h.mul( RE ) ).toVar();
	const r = float( exp( k.negate().div( 8. ) ) ).toVar(), m = float( exp( k.negate().div( 1.2 ) ) ).toVar(), o = float( max( 0., sub( 1., abs( k.sub( 25. ) ).div( 15. ) ) ) ).toVar();
	sr.assign( BR.mul( r ) );
	sm.assign( BMS.mul( m ) );
	ex.assign( sr.add( BME.mul( m ) ).add( OZ.mul( o ) ) );
	o_.get( 'sr' ).assign( sr );
	o_.get( 'sm' ).assign( sm );
	o_.get( 'ex' ).assign( ex );

	return o_;

}, { h: 'float', return: 'Med' } );

export const sph = /*@__PURE__*/ Fn( ( [ o, d, R ] ) => {

	const b = float( dot( o, d ) ).toVar();
	const q = vec3( o.sub( b.mul( d ) ) ).toVar();
	const c = float( R.mul( R ).sub( dot( q, q ) ) ).toVar();

	If( c.lessThan( 0. ), () => {

		return vec2( 1e9, - 1e9 );

	} );

	c.assign( sqrt( c ) );

	return vec2( b.negate().sub( c ), b.negate().add( c ) );

}, { o: 'vec3', d: 'vec3', R: 'float', return: 'vec2' } );

export const phR = /*@__PURE__*/ Fn( ( [ c ] ) => {

	return mul( .0596831, add( 1., c.mul( c ) ) );

}, { c: 'float', return: 'float' } );

export const phM = /*@__PURE__*/ Fn( ( [ c ] ) => {

	const g = float( .80 ).toVar();
	const d = float( add( 1., g.mul( g ) ).sub( mul( 2., g ).mul( c ) ) ).toVar();

	return mul( .1193662, sub( 1., g.mul( g ) ) ).mul( add( 1., c.mul( c ) ) ).div( add( 2., g.mul( g ) ).mul( d ).mul( sqrt( d ) ) );

}, { c: 'float', return: 'float' } );

export const tuv = /*@__PURE__*/ Fn( ( [ r, mu ] ) => {

	const H = float( sqrt( RT.mul( RT ).sub( 1. ) ) ).toVar(), rho = float( sqrt( max( r.mul( r ).sub( 1. ), 0. ) ) ).toVar(), d = float( max( 0., r.negate().mul( mu ).add( sqrt( max( r.mul( r ).mul( mu.mul( mu ).sub( 1. ) ).add( RT.mul( RT ) ), 0. ) ) ) ) ).toVar(), a = float( RT.sub( r ) ).toVar(), b = float( rho.add( H ) ).toVar();

	return vec2( d.sub( a ).div( b.sub( a ) ), rho.div( H ) ).mul( vec2( 255. / 256., 63. / 64. ) ).add( vec2( .5 / 256., .5 / 64. ) );

}, { r: 'float', mu: 'float', return: 'vec2' } );

export const trans = /*@__PURE__*/ Fn( ( [ r, mu ] ) => {

	const hz = float( sqrt( max( sub( 1., div( 1., r.mul( r ) ) ), 0. ) ).negate() ).toVar();
	const t = vec3( uT_s( tuv( clamp( r, 1., RT ), mu ) ).rgb ).toVar();

	return t.mul( smoothstep( - .0065, .0055, mu.sub( hz ) ) );

}, { r: 'float', mu: 'float', return: 'vec3' } );

export const ms = /*@__PURE__*/ Fn( ( [ r, m ] ) => {

	return uM_s( vec2( m.mul( .5 ).add( .5 ), clamp( r.sub( 1. ).div( HA ), .0, 1. ) ) ).rgb;

}, { r: 'float', m: 'float', return: 'vec3' } );

export const sunT = /*@__PURE__*/ Fn( ( [ z ] ) => {

	return trans( add( 1., max( z, 1. ).mul( 1e-3 ).div( RE ) ), uKs.z ).mul( PI ).mul( uKc );

}, { z: 'float', return: 'vec3' } );

export const irt = /*@__PURE__*/ Fn( ( [ m, z ] ) => {

	const x = float( clamp( m.add( .4 ).div( 1.4 ), 0., 1. ) ).toVar();

	return mix( uI_s( vec2( x, .25 ) ).rgb, uI_s( vec2( x, .75 ) ).rgb, clamp( z.sub( 800. ).div( 3200. ), 0., 1. ) );

}, { m: 'float', z: 'float', return: 'vec3' } );

export const irr0 = /*@__PURE__*/ Fn( ( [ z ] ) => {

	const q = vec3( irt( uSun.z, z ).mul( uEc ) ).toVar();

	If( uMo.y.greaterThan( 0. ), () => {

		q.addAssign( irt( uKs.z, z ).mul( uMo ) );

	} );

	return q;

}, { z: 'float', return: 'vec3' } );

export const irr = /*@__PURE__*/ Fn( ( [ z ] ) => {

	const q = vec3( irr0( z ) ).toVar();

	If( uOv.greaterThan( 0. ), () => {

		const g = vec3( vec3( dot( q, vec3( .3, .45, .25 ) ) ).mul( .75 ).add( q.mul( .25 ) ).add( sunT( z ).mul( max( uKs.z, 0. ) ).mul( .42 ) ).mul( vec3( .94, 1., 1.05 ) ).mul( uOd ) ).toVar();
		q.assign( mix( q, g, uOv ) );

	} );

	If( uZo.x.greaterThan( .002 ), () => {

		q.addAssign( vec3( .12, .80, .34 ).mul( uZo.x ).mul( .0030 ).mul( sub( 1., mul( .9, uOv ) ) ) );

	} );

	return q;

}, { z: 'float', return: 'vec3' } );

export const Air = struct( {
	L: 'vec3',
	T: 'vec3'
}, 'Air' );

export const air = /*@__PURE__*/ Fn( ( [ d, dist, n, jt ] ) => {

	const T = vec3( 0 ).toVar();
	const o = vec3( 0., 0., add( 1., uCz.mul( 1e-3 ).div( RE ) ) ).toVar();
	T.assign( vec3( 1. ) );
	const L = vec3( 0. ).toVar();
	const D = float( dist.mul( 1e-3 ).div( RE ) ).toVar();
	const sky = bool( dist.greaterThan( 2.5e5 ) ).toVar();
	const thn = float( select( sky, 1., mix( 1., .55, smoothstep( 5000., 13000., uCz ) ) ) ).toVar();

	If( sky, () => {

		const g = vec2( sph( o, d, 1. ) ).toVar(), t = vec2( sph( o, d, RT ) ).toVar();
		D.assign( select( g.x.greaterThan( 0. ).and( g.x.lessThan( 1e8 ) ), g.x, t.y ) );

	} );

	const mu = float( dot( d, uSun ) ).toVar(), pr = float( phR( mu ) ).toVar(), pm = float( phM( mu ) ).toVar(), N = float( n ).toVar();

	Loop( n, ( { i } ) => {

		const a = float( float( i ).div( N ) ).toVar(), b = float( float( i.add( 1 ) ).div( N ) ).toVar();

		If( sky, () => {

			a.mulAssign( a );
			b.mulAssign( b );

		} );

		const dx = float( b.sub( a ).mul( D ) ).toVar();
		const p = vec3( o.add( d.mul( a.mul( D ).add( dx.mul( add( .5, jt.mul( .4 ) ) ) ) ) ) ).toVar();
		const r = float( length( p ) ).toVar();
		const sr = vec3( 0 ).toVar(), ex = vec3( 0 ).toVar();
		const sm = float( 0 ).toVar();
		const q_ = med( max( r.sub( 1. ), 0. ) ).toVar();
		sr.assign( q_.get( 'sr' ) );
		sm.assign( q_.get( 'sm' ) );
		ex.assign( q_.get( 'ex' ) );
		sr.mulAssign( thn );
		sm.mulAssign( thn );
		ex.mulAssign( thn );
		const st = vec3( exp( ex.negate().mul( dx ) ) ).toVar();
		const m = float( dot( p, uSun ).div( r ) ).toVar();
		const S = vec3( trans( r, m ).mul( sr.mul( pr ).add( sm.mul( pm ) ) ).add( ms( r, m ).mul( sr.add( sm ) ) ) ).toVar();
		S.mulAssign( uEc );

		If( uMo.y.greaterThan( 0. ), () => {

			const m2 = float( dot( p, uKs ).div( r ) ).toVar(), mv = float( dot( d, uKs ) ).toVar();
			S.addAssign( trans( r, m2 ).mul( sr.mul( phR( mv ) ).add( sm.mul( phM( mv ) ) ) ).add( ms( r, m2 ).mul( sr.add( sm ) ) ).mul( uMo ) );

		} );

		S.addAssign( vec3( .0011, .0016, .0026 ).mul( .55 ).mul( sr.add( sm ) ) );
		L.addAssign( T.mul( S ).mul( sub( 1., st ) ).div( max( ex, 1e-7 ) ) );
		T.mulAssign( st );

	} );

	const o_ = Air().toVar();
	o_.get( 'L' ).assign( L.mul( PI ) );
	o_.get( 'T' ).assign( T );

	return o_;

}, { d: 'vec3', dist: 'float', n: 'int', jt: 'float', return: 'Air' } );

export const lutTR = /*@__PURE__*/ Fn( ( [ vUv ] ) => {

	const q = vec2( vUv.sub( vec2( .5 / 256., .5 / 64. ) ).div( vec2( 255. / 256., 63. / 64. ) ) ).toVar();
	const H = float( sqrt( RT.mul( RT ).sub( 1. ) ) ).toVar(), rho = float( H.mul( clamp( q.y, 0., 1. ) ) ).toVar(), r = float( sqrt( rho.mul( rho ).add( 1. ) ) ).toVar(), a = float( RT.sub( r ) ).toVar(), b = float( rho.add( H ) ).toVar(), d = float( a.add( clamp( q.x, 0., 1. ).mul( b.sub( a ) ) ) ).toVar();
	const mu = float( select( d.lessThanEqual( 0. ), 1., clamp( H.mul( H ).sub( rho.mul( rho ) ).sub( d.mul( d ) ).div( mul( 2., r ).mul( d ) ), - 1., 1. ) ) ).toVar();
	const s = vec3( 0. ).toVar();

	Loop( 60, ( { i } ) => {

		const t = float( float( i ).add( .5 ).div( 60. ).mul( d ) ).toVar();
		const h = float( sqrt( r.mul( r ).add( t.mul( t ) ).add( mul( 2., r ).mul( t ).mul( mu ) ) ).sub( 1. ) ).toVar();
		const sr = vec3( 0 ).toVar(), ex = vec3( 0 ).toVar();
		const sm = float( 0 ).toVar();
		const q_ = med( h ).toVar();
		sr.assign( q_.get( 'sr' ) );
		sm.assign( q_.get( 'sm' ) );
		ex.assign( q_.get( 'ex' ) );
		s.addAssign( ex.mul( d ).div( 60. ) );

	} );

	return vec4( exp( s.negate() ), 1. );

}, { vUv: 'vec2', return: 'vec4' } );

export const lutMS = /*@__PURE__*/ Fn( ( [ vUv ] ) => {

	const mus = float( vUv.x.mul( 2. ).sub( 1. ) ).toVar(), r = float( add( 1., clamp( vUv.y, .002, .998 ).mul( HA ) ) ).toVar();
	const p = vec3( 0., 0., r ).toVar(), s = vec3( sqrt( max( sub( 1., mus.mul( mus ) ), 0. ) ), 0., mus ).toVar();
	const L = vec3( 0. ).toVar(), F = vec3( 0. ).toVar();

	Loop( 64, ( { i } ) => {

		const a = float( float( i ).add( .5 ).div( 64. ) ).toVar(), z = float( sub( 1., mul( 2., a ) ) ).toVar(), ph = float( float( i ).mul( 2.3999632 ) ).toVar();
		const d = vec3( sqrt( sub( 1., z.mul( z ) ) ).mul( vec2( cos( ph ), sin( ph ) ) ), z ).toVar();
		const g = vec2( sph( p, d, 1. ) ).toVar(), t = vec2( sph( p, d, RT ) ).toVar();
		const hit = bool( g.x.greaterThan( 0. ).and( g.x.lessThan( 1e8 ) ) ).toVar();
		const D = float( select( hit, g.x, t.y ) ).toVar();
		const T = vec3( 1. ).toVar();

		Loop( { start: 0, end: 20, name: 'k' }, ( { k } ) => {

			const x = float( float( k ).add( .5 ).div( 20. ).mul( D ) ).toVar();
			const q = vec3( p.add( d.mul( x ) ) ).toVar();
			const R = float( length( q ) ).toVar();
			const sr = vec3( 0 ).toVar(), ex = vec3( 0 ).toVar();
			const sm = float( 0 ).toVar();
			const q_ = med( R.sub( 1. ) ).toVar();
			sr.assign( q_.get( 'sr' ) );
			sm.assign( q_.get( 'sm' ) );
			ex.assign( q_.get( 'ex' ) );
			const st = vec3( exp( ex.negate().mul( D ).div( 20. ) ) ).toVar(), sc = vec3( sr.add( sm ) ).toVar();
			const w = vec3( T.mul( sub( 1., st ) ).div( max( ex, 1e-6 ) ) ).toVar();
			L.addAssign( w.mul( sc ).mul( trans( R, dot( q, s ).div( R ) ) ).mul( .0795775 ) );
			F.addAssign( w.mul( sc ) );
			T.mulAssign( st );

		} );

		If( hit, () => {

			const q = vec3( normalize( p.add( d.mul( D ) ) ) ).toVar();
			L.addAssign( T.mul( trans( 1., dot( q, s ) ) ).mul( max( dot( q, s ), 0. ) ).mul( .3 ).div( PI ) );

		} );

	} );

	L.divAssign( 64. );
	F.divAssign( 64. );

	return vec4( L.div( sub( 1., F ) ), 1. );

}, { vUv: 'vec2', return: 'vec4' } );

export const lutIR = /*@__PURE__*/ Fn( ( [ vUv ] ) => {

	const mus = float( vUv.x.mul( 1.4 ).sub( .4 ) ).toVar(), r = float( add( 1., select( vUv.y.lessThan( .5 ), .8, 4. ).div( RE ) ) ).toVar();
	const p = vec3( 0., 0., r ).toVar(), s = vec3( sqrt( max( sub( 1., mus.mul( mus ) ), 0. ) ), 0., mus ).toVar(), E = vec3( 0. ).toVar();

	Loop( 96, ( { i } ) => {

		const u = float( float( i ).add( .5 ).div( 96. ) ).toVar(), ph = float( float( i ).mul( 2.3999632 ) ).toVar();
		const z = float( sqrt( sub( 1., u ) ) ).toVar();
		const d = vec3( sqrt( u ).mul( vec2( cos( ph ), sin( ph ) ) ), z ).toVar();
		const D = float( sph( p, d, RT ).y ).toVar(), c = float( dot( d, s ) ).toVar();
		const T = vec3( 1. ).toVar(), L = vec3( 0. ).toVar();

		Loop( { start: 0, end: 24, name: 'k' }, ( { k } ) => {

			const a = float( float( k ).div( 24. ) ).toVar(), b = float( float( k.add( 1 ) ).div( 24. ) ).toVar();
			const x0 = float( a.mul( a ).mul( D ) ).toVar(), x1 = float( b.mul( b ).mul( D ) ).toVar(), dx = float( x1.sub( x0 ) ).toVar();
			const q = vec3( p.add( d.mul( x0.add( dx.mul( .5 ) ) ) ) ).toVar();
			const R = float( length( q ) ).toVar();
			const sr = vec3( 0 ).toVar(), ex = vec3( 0 ).toVar();
			const sm = float( 0 ).toVar();
			const q_ = med( R.sub( 1. ) ).toVar();
			sr.assign( q_.get( 'sr' ) );
			sm.assign( q_.get( 'sm' ) );
			ex.assign( q_.get( 'ex' ) );
			const st = vec3( exp( ex.negate().mul( dx ) ) ).toVar();
			const m = float( dot( q, s ).div( R ) ).toVar();
			const S = vec3( trans( R, m ).mul( sr.mul( phR( c ) ).add( sm.mul( min( phM( c ), 1.2 ) ) ) ).add( ms( R, m ).mul( sr.add( sm ) ) ) ).toVar();
			L.addAssign( T.mul( S ).mul( sub( 1., st ) ).div( max( ex, 1e-6 ) ) );
			T.mulAssign( st );

		} );

		E.addAssign( L );

	} );

	return vec4( E.mul( PI ).div( 96. ).mul( PI ), 1. );

}, { vUv: 'vec2', return: 'vec4' } );
