/* TSL: przeniesione z wersji WebGL 2 */
import { float, Fn, vec2, clamp, ivec2, int, uv, floor, vec3, mul, sub, add, abs, smoothstep, max, If, mix, min, vec4, sqrt, dot, length, mat2, struct, fract, log2 } from 'three/tsl';
import { uH_f, hW, hH, uNw_s, uN_s, uK_s, uN_l, uK_l, uD_l, uO, uRg, hL } from '../dane.js';
import { osM, osH } from './osobliwosci.js';
import { pgM, usQ, usI, usH, usB } from './rzezba.js';
import { rzH } from './rozpad.js';
import { rvH } from './rzeki.js';
import { zbH } from './masy.js';


export const SZ = float( 49152. );
export const WD = float( 245760. );

export const iu = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return vec2( p.x.div( SZ ).add( .5 ), p.y.div( SZ ).add( .5 ).mul( .5 ) );

}, { p: 'vec2', return: 'vec2' } );

export const VO = vec2( 10000., 9000. );

export const cl8 = /*@__PURE__*/ Fn( ( [ c ] ) => {

	return clamp( c, ivec2( 0, 0 ), ivec2( 4095, 8191 ) );

}, { c: 'ivec2', return: 'ivec2' } );

export const bs3 = /*@__PURE__*/ Fn( ( [ c, j, X ] ) => {

	return X.x.mul( uH_f( cl8( c.add( ivec2( int( - 1 ), j ) ) ), 0 ) ).add( X.y.mul( uH_f( cl8( c.add( ivec2( 0, j ) ) ), 0 ) ) ).add( X.z.mul( uH_f( cl8( c.add( ivec2( 1, j ) ) ), 0 ) ) );

}, { c: 'ivec2', j: 'int', X: 'vec3', return: 'float' } );

export const bs = /*@__PURE__*/ Fn( ( [ uv ] ) => {

	const q = vec2( uv.mul( vec2( 4096., 8192. ) ) ).toVar();
	const c = ivec2( floor( q ) ).toVar();
	const f = vec2( q.sub( vec2( c ) ).sub( .5 ) ).toVar();
	const X = vec3( mul( .5, sub( .5, f.x ) ).mul( sub( .5, f.x ) ), sub( .75, f.x.mul( f.x ) ), mul( .5, add( .5, f.x ) ).mul( add( .5, f.x ) ) ).toVar(), Y = vec3( mul( .5, sub( .5, f.y ) ).mul( sub( .5, f.y ) ), sub( .75, f.y.mul( f.y ) ), mul( .5, add( .5, f.y ) ).mul( add( .5, f.y ) ) ).toVar();

	return Y.x.mul( bs3( c, int( - 1 ), X ) ).add( Y.y.mul( bs3( c, 0, X ) ) ).add( Y.z.mul( bs3( c, 1, X ) ) );

}, { uv: 'vec2', return: 'float' } );

export const inn = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const a = vec2( abs( vec2( p.x, p.y.sub( SZ.mul( .5 ) ) ) ) ).toVar();

	return sub( 1., smoothstep( - 1500., - 60., max( a.x.sub( SZ.mul( .5 ) ), a.y.sub( SZ ) ) ) );

}, { p: 'vec2', return: 'float' } );

export const hgt = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	const k = float( inn( p ) ).toVar();
	const w = float( 0. ).toVar();

	If( k.lessThan( 1. ), () => {

		w.assign( hW( p.div( WD ).add( .5 ), max( l.sub( 3.32 ), 0. ) ) );

	} );

	If( k.lessThanEqual( 0. ), () => {

		return w;

	} );

	const uv = vec2( iu( p ) ).toVar();
	const h = float( 0. ).toVar();

	If( l.lessThan( 1. ), () => {

		h.assign( bs( uv ) );

	} );

	If( l.greaterThan( 0. ), () => {

		h.assign( mix( h, hH( uv, l ), min( l, 1. ) ) );

	} );

	return mix( w, h, k );

}, { p: 'vec2', l: 'float', return: 'float' } );

export const nmap = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const k = float( inn( p ) ).toVar();
	const w = vec4( uNw_s( p.div( WD ).add( .5 ) ) ).toVar(), a = vec4( uN_s( iu( p ) ) ).toVar();
	const c = vec4( mix( w, a, k ) ).toVar();

	return c;

}, { p: 'vec2', return: 'vec4' } );

export const nrmOf = /*@__PURE__*/ Fn( ( [ c ] ) => {

	const g = vec2( c.rg.mul( 2. ).sub( 1. ) ).toVar();
	g.mulAssign( abs( g ) );

	return vec3( g, sqrt( max( sub( 1., dot( g, g ) ), .02 ) ) );

}, { c: 'vec4', return: 'vec3' } );

export const dune = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const k = float( inn( p ) ).toVar();

	return uK_s( iu( p ) ).b.mul( k );

}, { p: 'vec2', return: 'float' } );

export const vq = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return length( p.sub( VO ) ).mul( 1e-3 );

}, { p: 'vec2', return: 'float' } );

export const skR = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	const f = float( clamp( sub( 1., l.add( 1.2 ).mul( .7 ) ), 0., 1. ) ).toVar();
	f.mulAssign( sub( 1., osM( p ) ).mul( sub( 1., mul( .94, pgM( p ) ) ) ) );

	If( f.lessThanEqual( 0. ).or( inn( p ).lessThanEqual( .5 ) ), () => {

		return 0.;

	} );

	const n = vec3( nrmOf( uN_l( iu( p ), 0. ) ) ).toVar();
	const rk = float( smoothstep( .20, .55, length( n.xy ).div( n.z ) ).mul( sub( 1., uK_l( iu( p ), 0. ).b ) ) ).toVar();

	return rk.mul( f ).mul( uD_l( p.div( 43. ), 0., add( 2., max( l.add( 3. ), 0. ) ) ).b.sub( .5 ).mul( 4.5 ).add( uD_l( p.mul( mat2( .8, - .6, .6, .8 ) ).div( 210. ), 0., 1. ).b.sub( .5 ).mul( 13. ) ) );

}, { p: 'vec2', l: 'float', return: 'float' } );

export const Tv = struct( {
	P: 'vec3',
	L: 'float',
	rel: 'vec3'
}, 'Tv' );

export const terenV = /*@__PURE__*/ Fn( ( [ aG, aI, fa ] ) => {

	const cell = float( aI.z.div( 64. ) ).toVar();
	const g = vec2( aG.mul( 64. ) ).toVar(), p = vec2( aI.xy.add( g.mul( cell ) ) ).toVar();
	const z0 = float( aI.w ).toVar();
	const d = float( length( vec3( p.sub( uO.xy ), uO.z.sub( hgt( p, 3. ) ) ) ) ).toVar();
	const R = float( aI.z.mul( uRg ) ).toVar();
	const m = float( smoothstep( .62, .95, d.div( R ) ) ).toVar();
	p.subAssign( fract( g.mul( .5 ) ).mul( 2. ).mul( cell ).mul( m ) );
	const l = float( log2( cell.div( 12. ) ).add( m ) ).toVar();
	const z = float( 0 ).toVar();
	z.assign( hgt( p, l ) );
	z.addAssign( skR( p, l ) );

	If( osM( p ).greaterThan( 0. ), () => {

		z.assign( osH( p, z ) );

	} );

	const ud = float( sub( 1., smoothstep( 500., 1100., length( vec3( p.sub( uO.xy ), uO.z.sub( 800. ) ) ) ) ) ).toVar();

	If( ud.greaterThan( 0. ), () => {

		const uq = vec4( usQ( p ) ).toVar();

		If( usI( uq ), () => {

			z.assign( mix( z, usH( p, uq, usB( p, uq ) ), ud ) );

		} );

		z.addAssign( rzH( p ).mul( ud ) );

	} );

	const rv = float( sub( 1., smoothstep( 900., 1500., length( vec3( p.sub( uO.xy ), uO.z.sub( z0 ) ) ) ) ) ).toVar();

	If( rv.greaterThan( 0. ), () => {

		z.assign( mix( z, rvH( p, z ), rv ) );

	} );

	z.assign( zbH( p, z ) );
	z.subAssign( fa.mul( cell.mul( 8. ).add( .4 ) ) );
	const e = vec2( p.sub( uO.xy ) ).toVar();
	const r_ = Tv().toVar();
	r_.get( 'P' ).assign( vec3( p, z ) );
	r_.get( 'L' ).assign( length( vec3( e, z.sub( uO.z ) ) ) );
	r_.get( 'rel' ).assign( vec3( e, z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );

	return r_;

}, { aG: 'vec2', aI: 'vec4', fa: 'float', return: 'Tv' } );

export const wodaV = /*@__PURE__*/ Fn( ( [ aG, aI ] ) => {

	const p = vec2( aI.xy.add( aG.mul( aI.z ) ) ).toVar();
	const z = float( hL( iu( p ) ) ).toVar();
	const e = vec2( p.sub( uO.xy ) ).toVar();
	const r_ = Tv().toVar();
	r_.get( 'P' ).assign( vec3( p, z ) );
	r_.get( 'L' ).assign( length( vec3( e, z.sub( uO.z ) ) ) );
	r_.get( 'rel' ).assign( vec3( e, z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );

	return r_;

}, { aG: 'vec2', aI: 'vec4', return: 'Tv' } );
